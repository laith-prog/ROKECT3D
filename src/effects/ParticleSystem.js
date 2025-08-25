import * as THREE from 'three';

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.particlePool = [];
        this.maxParticles = 100;
        
        this.geometry = new THREE.BufferGeometry();
        this.material = new THREE.PointsMaterial({
            color: 0xff6600,
            size: 0.1,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });
        
        this.points = new THREE.Points(this.geometry, this.material);
        this.scene.add(this.points);
        
        this.initializeParticlePool();
    }

    initializeParticlePool() {
        const positions = new Float32Array(this.maxParticles * 3);
        const colors = new Float32Array(this.maxParticles * 3);
        const sizes = new Float32Array(this.maxParticles);
        
        for (let i = 0; i < this.maxParticles; i++) {
            // Initialize with default values
            positions[i * 3] = 0;
            positions[i * 3 + 1] = 0;
            positions[i * 3 + 2] = 0;
            
            colors[i * 3] = 1;     // R
            colors[i * 3 + 1] = 0.4; // G
            colors[i * 3 + 2] = 0;   // B
            
            sizes[i] = 0;
            
            this.particlePool.push({
                position: new THREE.Vector3(),
                velocity: new THREE.Vector3(),
                life: 0,
                maxLife: 1,
                size: 0.1,
                active: false
            });
        }
        
        this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        this.material.vertexColors = true;
    }

    emit(position, velocity, count = 5) {
        for (let i = 0; i < count; i++) {
            const particle = this.getInactiveParticle();
            if (particle) {
                particle.position.copy(position);
                particle.position.add(new THREE.Vector3(
                    (Math.random() - 0.5) * 0.2,
                    (Math.random() - 0.5) * 0.2,
                    (Math.random() - 0.5) * 0.2
                ));
                
                particle.velocity.copy(velocity);
                particle.velocity.add(new THREE.Vector3(
                    (Math.random() - 0.5) * 2,
                    (Math.random() - 0.5) * 2,
                    (Math.random() - 0.5) * 2
                ));
                
                particle.life = 0;
                particle.maxLife = 0.5 + Math.random() * 1;
                particle.size = 0.05 + Math.random() * 0.1;
                particle.active = true;
            }
        }
    }

    getInactiveParticle() {
        return this.particlePool.find(p => !p.active);
    }

    update(deltaTime) {
        const positions = this.geometry.attributes.position.array;
        const colors = this.geometry.attributes.color.array;
        const sizes = this.geometry.attributes.size.array;
        
        for (let i = 0; i < this.particlePool.length; i++) {
            const particle = this.particlePool[i];
            
            if (particle.active) {
                // Update particle life
                particle.life += deltaTime;
                
                if (particle.life >= particle.maxLife) {
                    particle.active = false;
                    sizes[i] = 0;
                    continue;
                }
                
                // Update position
                particle.position.add(
                    particle.velocity.clone().multiplyScalar(deltaTime)
                );
                
                // Apply gravity
                particle.velocity.y -= 9.82 * deltaTime;
                
                // Update buffer attributes
                positions[i * 3] = particle.position.x;
                positions[i * 3 + 1] = particle.position.y;
                positions[i * 3 + 2] = particle.position.z;
                
                // Fade out over time
                const lifeRatio = particle.life / particle.maxLife;
                const alpha = 1 - lifeRatio;
                
                // Color transition from yellow to red to black
                if (lifeRatio < 0.5) {
                    colors[i * 3] = 1;     // R
                    colors[i * 3 + 1] = 1 - lifeRatio; // G
                    colors[i * 3 + 2] = 0; // B
                } else {
                    colors[i * 3] = 1 - (lifeRatio - 0.5) * 2; // R
                    colors[i * 3 + 1] = 0; // G
                    colors[i * 3 + 2] = 0; // B
                }
                
                sizes[i] = particle.size * alpha;
            } else {
                sizes[i] = 0;
            }
        }
        
        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.color.needsUpdate = true;
        this.geometry.attributes.size.needsUpdate = true;
    }

    destroy() {
        this.scene.remove(this.points);
        this.geometry.dispose();
        this.material.dispose();
    }
}