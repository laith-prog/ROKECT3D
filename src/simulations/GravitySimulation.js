import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class GravitySimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            centralMass: 100,
            orbitingMass: 1,
            initialVelocity: 8,
            distance: 10,
            gravitationalConstant: 1
        };

        this.centralBody = null;
        this.orbitingBody = null;
        this.centralMesh = null;
        this.orbitingMesh = null;
        this.orbitTrail = null;
        this.trailPoints = [];
    }

    initialize() {
        if (this.isInitialized) return;
        
        // Disable default gravity for this simulation
        this.physicsEngine.setGravity(0, 0, 0);
        
        this.createCentralBody();
        this.createOrbitingBody();
        this.createOrbitTrail();
        
        this.isInitialized = true;
    }

    createCentralBody() {
        // Visual central body
        const geometry = new THREE.SphereGeometry(1, 16, 16);
        const material = new THREE.MeshPhongMaterial({ 
            color: 0xffd700,
            emissive: 0x332200
        });
        this.centralMesh = new THREE.Mesh(geometry, material);
        this.addObject(this.centralMesh);

        // Physics body (static)
        this.centralBody = this.physicsEngine.createSphere(1, [0, 0, 0], 0);
        this.addBody(this.centralBody);
        this.linkMeshToBody(this.centralMesh, this.centralBody);
    }

    createOrbitingBody() {
        // Visual orbiting body
        const geometry = new THREE.SphereGeometry(0.3, 16, 16);
        const material = new THREE.MeshPhongMaterial({ color: 0x4ecdc4 });
        this.orbitingMesh = new THREE.Mesh(geometry, material);
        this.orbitingMesh.castShadow = true;
        this.addObject(this.orbitingMesh);

        // Physics body
        this.orbitingBody = this.physicsEngine.createSphere(
            0.3, 
            [this.parameters.distance, 0, 0], 
            this.parameters.orbitingMass
        );
        this.orbitingBody.velocity.set(0, this.parameters.initialVelocity, 0);
        this.addBody(this.orbitingBody);
        this.linkMeshToBody(this.orbitingMesh, this.orbitingBody);
    }

    createOrbitTrail() {
        const geometry = new THREE.BufferGeometry();
        const material = new THREE.LineBasicMaterial({ 
            color: 0x4ecdc4,
            transparent: true,
            opacity: 0.5
        });
        
        this.orbitTrail = new THREE.Line(geometry, material);
        this.addObject(this.orbitTrail);
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.isInitialized) return;
        
        this.applyGravitationalForce();
        this.updateOrbitTrail();
    }

    applyGravitationalForce() {
        const centralPos = this.centralBody.position;
        const orbitingPos = this.orbitingBody.position;
        
        // Calculate distance vector
        const dx = centralPos.x - orbitingPos.x;
        const dy = centralPos.y - orbitingPos.y;
        const dz = centralPos.z - orbitingPos.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        if (distance > 0) {
            // Calculate gravitational force magnitude
            const forceMagnitude = (this.parameters.gravitationalConstant * 
                                  this.parameters.centralMass * 
                                  this.parameters.orbitingMass) / (distance * distance);
            
            // Calculate force components
            const forceX = forceMagnitude * (dx / distance);
            const forceY = forceMagnitude * (dy / distance);
            const forceZ = forceMagnitude * (dz / distance);
            
            // Apply force to orbiting body
            this.physicsEngine.applyForce(this.orbitingBody, [forceX, forceY, forceZ]);
        }
    }

    updateOrbitTrail() {
        // Add current position to trail
        this.trailPoints.push(new THREE.Vector3(
            this.orbitingBody.position.x,
            this.orbitingBody.position.y,
            this.orbitingBody.position.z
        ));
        
        // Limit trail length
        if (this.trailPoints.length > 200) {
            this.trailPoints.shift();
        }
        
        // Update trail geometry
        this.orbitTrail.geometry.setFromPoints(this.trailPoints);
    }

    getControls() {
        return [
            {
                name: 'centralMass',
                label: 'Central Mass',
                type: 'range',
                min: 10,
                max: 500,
                step: 10,
                value: this.parameters.centralMass
            },
            {
                name: 'orbitingMass',
                label: 'Orbiting Mass',
                type: 'range',
                min: 0.1,
                max: 10,
                step: 0.1,
                value: this.parameters.orbitingMass
            },
            {
                name: 'initialVelocity',
                label: 'Initial Velocity',
                type: 'range',
                min: 1,
                max: 20,
                step: 0.5,
                value: this.parameters.initialVelocity
            },
            {
                name: 'gravitationalConstant',
                label: 'Gravitational Constant',
                type: 'range',
                min: 0.1,
                max: 5,
                step: 0.1,
                value: this.parameters.gravitationalConstant
            }
        ];
    }

    getInfo() {
        return {
            title: 'Gravitational Field',
            description: 'Simulation of orbital mechanics showing how objects orbit under gravitational attraction.',
            equations: [
                'F = G(m₁m₂)/r² (Newton\'s law of gravitation)',
                'v = √(GM/r) (Orbital velocity)',
                'T = 2π√(r³/GM) (Orbital period)',
                'a = v²/r (Centripetal acceleration)'
            ],
            currentValues: this.parameters
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;
        
        if (name === 'orbitingMass' && this.orbitingBody) {
            this.orbitingBody.mass = value;
            this.orbitingBody.updateMassProperties();
        }
    }
}