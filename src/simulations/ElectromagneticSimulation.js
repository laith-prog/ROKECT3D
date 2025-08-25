import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class ElectromagneticSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            charge1: 1,
            charge2: -1,
            mass1: 1,
            mass2: 1,
            distance: 5,
            electricConstant: 10
        };

        this.charge1Body = null;
        this.charge2Body = null;
        this.charge1Mesh = null;
        this.charge2Mesh = null;
        this.fieldLines = [];
    }

    initialize() {
        if (this.isInitialized) return;
        
        // Disable gravity for this simulation
        this.physicsEngine.setGravity(0, 0, 0);
        
        this.createCharges();
        this.createFieldVisualization();
        
        this.isInitialized = true;
    }

    createCharges() {
        // Charge 1 (positive)
        const geometry1 = new THREE.SphereGeometry(0.3, 16, 16);
        const material1 = new THREE.MeshPhongMaterial({ 
            color: this.parameters.charge1 > 0 ? 0xff4444 : 0x4444ff
        });
        this.charge1Mesh = new THREE.Mesh(geometry1, material1);
        this.addObject(this.charge1Mesh);

        this.charge1Body = this.physicsEngine.createSphere(
            0.3, 
            [-this.parameters.distance/2, 0, 0], 
            this.parameters.mass1
        );
        this.addBody(this.charge1Body);
        this.linkMeshToBody(this.charge1Mesh, this.charge1Body);

        // Charge 2 (negative)
        const geometry2 = new THREE.SphereGeometry(0.3, 16, 16);
        const material2 = new THREE.MeshPhongMaterial({ 
            color: this.parameters.charge2 > 0 ? 0xff4444 : 0x4444ff
        });
        this.charge2Mesh = new THREE.Mesh(geometry2, material2);
        this.addObject(this.charge2Mesh);

        this.charge2Body = this.physicsEngine.createSphere(
            0.3, 
            [this.parameters.distance/2, 0, 0], 
            this.parameters.mass2
        );
        this.addBody(this.charge2Body);
        this.linkMeshToBody(this.charge2Mesh, this.charge2Body);
    }

    createFieldVisualization() {
        // Create electric field lines visualization
        // This is a simplified representation
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * 2 * Math.PI;
            const geometry = new THREE.BufferGeometry();
            const material = new THREE.LineBasicMaterial({ 
                color: 0xffff00,
                transparent: true,
                opacity: 0.6
            });
            
            const fieldLine = new THREE.Line(geometry, material);
            this.fieldLines.push(fieldLine);
            this.addObject(fieldLine);
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.isInitialized) return;
        
        this.applyElectricForce();
        this.updateFieldVisualization();
    }

    applyElectricForce() {
        const pos1 = this.charge1Body.position;
        const pos2 = this.charge2Body.position;
        
        // Calculate distance vector
        const dx = pos2.x - pos1.x;
        const dy = pos2.y - pos1.y;
        const dz = pos2.z - pos1.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        if (distance > 0.1) { // Avoid singularity
            // Coulomb's law: F = k * q1 * q2 / r²
            const forceMagnitude = (this.parameters.electricConstant * 
                                  this.parameters.charge1 * 
                                  this.parameters.charge2) / (distance * distance);
            
            // Calculate force components
            const forceX = forceMagnitude * (dx / distance);
            const forceY = forceMagnitude * (dy / distance);
            const forceZ = forceMagnitude * (dz / distance);
            
            // Apply equal and opposite forces
            this.physicsEngine.applyForce(this.charge1Body, [-forceX, -forceY, -forceZ]);
            this.physicsEngine.applyForce(this.charge2Body, [forceX, forceY, forceZ]);
        }
    }

    updateFieldVisualization() {
        // Update field lines (simplified visualization)
        const pos1 = this.charge1Body.position;
        const pos2 = this.charge2Body.position;
        
        this.fieldLines.forEach((line, index) => {
            const angle = (index / this.fieldLines.length) * 2 * Math.PI;
            const points = [];
            
            // Create field line from charge 1
            for (let t = 0; t <= 1; t += 0.1) {
                const x = pos1.x + Math.cos(angle) * t * 3;
                const y = pos1.y + Math.sin(angle) * t * 3;
                const z = pos1.z;
                points.push(new THREE.Vector3(x, y, z));
            }
            
            line.geometry.setFromPoints(points);
        });
    }

    getControls() {
        return [
            {
                name: 'charge1',
                label: 'Charge 1',
                type: 'range',
                min: -5,
                max: 5,
                step: 0.1,
                value: this.parameters.charge1
            },
            {
                name: 'charge2',
                label: 'Charge 2',
                type: 'range',
                min: -5,
                max: 5,
                step: 0.1,
                value: this.parameters.charge2
            },
            {
                name: 'electricConstant',
                label: 'Electric Constant',
                type: 'range',
                min: 1,
                max: 50,
                step: 1,
                value: this.parameters.electricConstant
            }
        ];
    }

    getInfo() {
        return {
            title: 'Electromagnetic Field',
            description: 'Simulation of electric charges and their interactions through Coulomb\'s law.',
            equations: [
                'F = k(q₁q₂)/r² (Coulomb\'s law)',
                'E = F/q (Electric field)',
                'U = k(q₁q₂)/r (Electric potential energy)',
                'F = qE (Force on charge in field)'
            ],
            currentValues: this.parameters
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;
        
        // Update charge colors based on sign
        if (name === 'charge1' && this.charge1Mesh) {
            this.charge1Mesh.material.color.setHex(value > 0 ? 0xff4444 : 0x4444ff);
        }
        if (name === 'charge2' && this.charge2Mesh) {
            this.charge2Mesh.material.color.setHex(value > 0 ? 0xff4444 : 0x4444ff);
        }
    }
}