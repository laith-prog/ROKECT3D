import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class ParticleSystemSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            particleCount: 50,
            gravity: 9.82,
            initialVelocity: 10,
            spread: 30,
            lifetime: 5
        };

        this.particleSystem = null;
        this.particles = [];
    }

    initialize() {
        if (this.isInitialized) return;
        
        this.createParticleSystem();
        this.isInitialized = true;
    }

    createParticleSystem() {
        // Create particle system using Points
        const geometry = new THREE.BufferGeometry();
        const material = new THREE.PointsMaterial({
            color: 0xff6b6b,
            size: 0.1,
            transparent: true,
            opacity: 0.8
        });
        
        this.particleSystem = new THREE.Points(geometry, material);
        this.addObject(this.particleSystem);
        
        this.resetParticles();
    }

    resetParticles() {
        this.particles = [];
        const positions = [];
        const velocities = [];
        
        for (let i = 0; i < this.parameters.particleCount; i++) {
            // Initial position
            positions.push(0, 2, 0);
            
            // Random initial velocity
            const angle = (Math.random() - 0.5) * this.parameters.spread * Math.PI / 180;
            const speed = this.parameters.initialVelocity * (0.5 + Math.random() * 0.5);
            
            velocities.push(
                speed * Math.sin(angle),
                speed * Math.cos(angle),
                (Math.random() - 0.5) * speed * 0.2
            );
            
            this.particles.push({
                life: 0,
                maxLife: this.parameters.lifetime * (0.5 + Math.random() * 0.5)
            });
        }
        
        this.particleSystem.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        this.velocities = velocities;
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.isInitialized) return;
        
        this.updateParticles(deltaTime);
    }

    updateParticles(deltaTime) {
        const positions = this.particleSystem.geometry.attributes.position.array;
        
        for (let i = 0; i < this.parameters.particleCount; i++) {
            const i3 = i * 3;
            const particle = this.particles[i];
            
            // Update lifetime
            particle.life += deltaTime;
            
            if (particle.life < particle.maxLife) {
                // Update position
                positions[i3] += this.velocities[i3] * deltaTime;
                positions[i3 + 1] += this.velocities[i3 + 1] * deltaTime;
                positions[i3 + 2] += this.velocities[i3 + 2] * deltaTime;
                
                // Apply gravity
                this.velocities[i3 + 1] -= this.parameters.gravity * deltaTime;
                
                // Ground collision
                if (positions[i3 + 1] < 0) {
                    positions[i3 + 1] = 0;
                    this.velocities[i3 + 1] *= -0.5; // Bounce with energy loss
                }
            } else {
                // Reset particle
                positions[i3] = 0;
                positions[i3 + 1] = 2;
                positions[i3 + 2] = 0;
                
                const angle = (Math.random() - 0.5) * this.parameters.spread * Math.PI / 180;
                const speed = this.parameters.initialVelocity * (0.5 + Math.random() * 0.5);
                
                this.velocities[i3] = speed * Math.sin(angle);
                this.velocities[i3 + 1] = speed * Math.cos(angle);
                this.velocities[i3 + 2] = (Math.random() - 0.5) * speed * 0.2;
                
                particle.life = 0;
            }
        }
        
        this.particleSystem.geometry.attributes.position.needsUpdate = true;
    }

    getControls() {
        return [
            {
                name: 'particleCount',
                label: 'Particle Count',
                type: 'range',
                min: 10,
                max: 200,
                step: 10,
                value: this.parameters.particleCount
            },
            {
                name: 'initialVelocity',
                label: 'Initial Velocity',
                type: 'range',
                min: 5,
                max: 30,
                step: 1,
                value: this.parameters.initialVelocity
            },
            {
                name: 'spread',
                label: 'Spread (degrees)',
                type: 'range',
                min: 10,
                max: 90,
                step: 5,
                value: this.parameters.spread
            },
            {
                name: 'gravity',
                label: 'Gravity',
                type: 'range',
                min: 0,
                max: 20,
                step: 0.5,
                value: this.parameters.gravity
            }
        ];
    }

    getInfo() {
        return {
            title: 'Particle System',
            description: 'A system of particles affected by gravity and collisions, demonstrating collective behavior.',
            equations: [
                'v = v₀ + at',
                's = s₀ + v₀t + ½at²',
                'F = ma',
                'E = ½mv²'
            ],
            currentValues: this.parameters
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;
        
        if (name === 'particleCount') {
            this.resetParticles();
        }
    }
}