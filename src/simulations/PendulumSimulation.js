import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class PendulumSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            length: 5,
            mass: 1,
            initialAngle: 30,
            gravity: 9.82,
            damping: 0.01,
            amplitude: 30
        };

        this.pendulumBob = null;
        this.pendulumBody = null;
        this.anchorBody = null;
        this.constraint = null;
        this.rod = null;
        this.anchor = null;
        
        this.angleHistory = [];
        this.energyHistory = [];
        this.period = 0;
        this.frequency = 0;
    }

    initialize() {
        if (this.isInitialized) return;

        // Set gravity
        this.physicsEngine.setGravity(0, -this.parameters.gravity, 0);

        // Create pendulum components
        this.createAnchor();
        this.createPendulumBob();
        this.createRod();
        this.createConstraint();
        
        // Set initial position
        this.setInitialPosition();

        // Calculate theoretical values
        this.calculateTheoreticalValues();

        this.isInitialized = true;
    }

    createAnchor() {
        // Visual anchor
        const anchorGeometry = new THREE.SphereGeometry(0.2, 16, 16);
        const anchorMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x666666,
            shininess: 100
        });
        this.anchor = new THREE.Mesh(anchorGeometry, anchorMaterial);
        this.anchor.position.set(0, 8, 0);
        this.addObject(this.anchor);

        // Physics anchor (static body)
        this.anchorBody = this.physicsEngine.createSphere(0.2, [0, 8, 0], 0);
        this.addBody(this.anchorBody);
        this.linkMeshToBody(this.anchor, this.anchorBody);
    }

    createPendulumBob() {
        // Visual pendulum bob
        const bobGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const bobMaterial = new THREE.MeshPhongMaterial({ 
            color: 0xff6b6b,
            shininess: 100
        });
        this.pendulumBob = new THREE.Mesh(bobGeometry, bobMaterial);
        this.pendulumBob.castShadow = true;
        this.addObject(this.pendulumBob);

        // Physics body
        this.pendulumBody = this.physicsEngine.createSphere(0.3, [0, 3, 0], this.parameters.mass);
        this.addBody(this.pendulumBody);
        this.linkMeshToBody(this.pendulumBob, this.pendulumBody);

        // Add some damping
        this.pendulumBody.material = this.physicsEngine.createCustomMaterial('pendulum', {
            friction: this.parameters.damping,
            restitution: 0.1
        });
    }

    createRod() {
        // Visual rod (line)
        const rodGeometry = new THREE.BufferGeometry();
        const rodMaterial = new THREE.LineBasicMaterial({ 
            color: 0xcccccc,
            linewidth: 3
        });
        
        this.rod = new THREE.Line(rodGeometry, rodMaterial);
        this.addObject(this.rod);
    }

    createConstraint() {
        // Create distance constraint to simulate the rod
        this.constraint = this.physicsEngine.createDistanceConstraint(
            this.anchorBody,
            this.pendulumBody,
            this.parameters.length,
            [0, 0, 0],
            [0, 0, 0]
        );
        this.addConstraint(this.constraint);
    }

    setInitialPosition() {
        const angle = this.parameters.initialAngle * Math.PI / 180;
        const x = this.parameters.length * Math.sin(angle);
        const y = 8 - this.parameters.length * Math.cos(angle);
        
        this.pendulumBody.position.set(x, y, 0);
        this.pendulumBody.velocity.set(0, 0, 0);
        this.pendulumBody.angularVelocity.set(0, 0, 0);
    }

    calculateTheoreticalValues() {
        // Small angle approximation: T = 2π√(L/g)
        this.period = 2 * Math.PI * Math.sqrt(this.parameters.length / this.parameters.gravity);
        this.frequency = 1 / this.period;
    }

    update(deltaTime) {
        super.update(deltaTime);

        if (!this.isInitialized) return;

        // Update rod visualization
        this.updateRodVisualization();
        
        // Apply damping
        this.applyDamping();
        
        // Calculate current angle
        const currentAngle = this.calculateCurrentAngle();
        this.angleHistory.push({
            time: this.animationTime,
            angle: currentAngle
        });

        // Calculate energy
        const kineticEnergy = this.calculateKineticEnergy(this.pendulumBody);
        const potentialEnergy = this.calculatePotentialEnergy(this.pendulumBody, this.pendulumBody.position.y);
        const totalEnergy = kineticEnergy + potentialEnergy;
        
        this.energyHistory.push({
            time: this.animationTime,
            kinetic: kineticEnergy,
            potential: potentialEnergy,
            total: totalEnergy
        });

        // Keep history manageable
        if (this.angleHistory.length > 1000) {
            this.angleHistory.shift();
            this.energyHistory.shift();
        }

        // Update results
        this.updateResults();
    }

    updateRodVisualization() {
        const anchorPos = this.anchorBody.position;
        const bobPos = this.pendulumBody.position;
        
        const points = [
            new THREE.Vector3(anchorPos.x, anchorPos.y, anchorPos.z),
            new THREE.Vector3(bobPos.x, bobPos.y, bobPos.z)
        ];
        
        this.rod.geometry.setFromPoints(points);
    }

    applyDamping() {
        if (this.parameters.damping > 0) {
            const velocity = this.pendulumBody.velocity;
            const dampingForce = {
                x: -this.parameters.damping * velocity.x,
                y: -this.parameters.damping * velocity.y,
                z: -this.parameters.damping * velocity.z
            };
            
            this.physicsEngine.applyForce(this.pendulumBody, [dampingForce.x, dampingForce.y, dampingForce.z]);
        }
    }

    calculateCurrentAngle() {
        const anchorPos = this.anchorBody.position;
        const bobPos = this.pendulumBody.position;
        
        const dx = bobPos.x - anchorPos.x;
        const dy = bobPos.y - anchorPos.y;
        
        // Angle from vertical (positive is clockwise)
        const angle = Math.atan2(dx, -dy) * 180 / Math.PI;
        return angle;
    }

    updateResults() {
        const currentAngle = this.calculateCurrentAngle();
        const angularVelocity = this.calculateAngularVelocity();
        const kineticEnergy = this.calculateKineticEnergy(this.pendulumBody);
        const potentialEnergy = this.calculatePotentialEnergy(this.pendulumBody);
        const totalEnergy = kineticEnergy + potentialEnergy;

        this.results = {
            currentAngle: this.formatNumber(currentAngle),
            angularVelocity: this.formatNumber(angularVelocity),
            period: this.formatNumber(this.period),
            frequency: this.formatNumber(this.frequency),
            kineticEnergy: this.formatNumber(kineticEnergy),
            potentialEnergy: this.formatNumber(potentialEnergy),
            totalEnergy: this.formatNumber(totalEnergy),
            position: this.formatVector(this.pendulumBody.position),
            velocity: this.formatVector(this.pendulumBody.velocity)
        };
    }

    calculateAngularVelocity() {
        const anchorPos = this.anchorBody.position;
        const bobPos = this.pendulumBody.position;
        const bobVel = this.pendulumBody.velocity;
        
        // Calculate radius vector
        const r = {
            x: bobPos.x - anchorPos.x,
            y: bobPos.y - anchorPos.y,
            z: bobPos.z - anchorPos.z
        };
        
        // Calculate tangential velocity component
        const rMag = Math.sqrt(r.x * r.x + r.y * r.y + r.z * r.z);
        if (rMag === 0) return 0;
        
        // Cross product of r and v, then divide by r²
        const crossProduct = r.x * bobVel.y - r.y * bobVel.x;
        const angularVel = crossProduct / (rMag * rMag);
        
        return angularVel;
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;

        switch (name) {
            case 'gravity':
                this.physicsEngine.setGravity(0, -value, 0);
                this.calculateTheoreticalValues();
                break;
            case 'mass':
                if (this.pendulumBody) {
                    this.pendulumBody.mass = value;
                    this.pendulumBody.updateMassProperties();
                }
                break;
            case 'length':
                this.calculateTheoreticalValues();
                // Note: Changing length requires recreating the constraint
                break;
            case 'initialAngle':
                this.setInitialPosition();
                break;
            case 'damping':
                if (this.pendulumBody) {
                    this.pendulumBody.material = this.physicsEngine.createCustomMaterial('pendulum', {
                        friction: value,
                        restitution: 0.1
                    });
                }
                break;
        }
    }

    getControls() {
        return [
            {
                name: 'length',
                label: 'Length (m)',
                type: 'range',
                min: 1,
                max: 10,
                step: 0.1,
                value: this.parameters.length
            },
            {
                name: 'mass',
                label: 'Mass (kg)',
                type: 'range',
                min: 0.1,
                max: 5,
                step: 0.1,
                value: this.parameters.mass
            },
            {
                name: 'initialAngle',
                label: 'Initial Angle (degrees)',
                type: 'range',
                min: -90,
                max: 90,
                step: 1,
                value: this.parameters.initialAngle
            },
            {
                name: 'gravity',
                label: 'Gravity (m/s²)',
                type: 'range',
                min: 1,
                max: 20,
                step: 0.1,
                value: this.parameters.gravity
            },
            {
                name: 'damping',
                label: 'Damping',
                type: 'range',
                min: 0,
                max: 0.1,
                step: 0.001,
                value: this.parameters.damping
            }
        ];
    }

    getInfo() {
        return {
            title: 'Simple Pendulum',
            description: 'A simple pendulum consists of a mass suspended from a fixed point by a string or rod. It exhibits simple harmonic motion for small angles.',
            equations: [
                'T = 2π√(L/g) (small angle approximation)',
                'θ(t) = θ₀ cos(ωt + φ)',
                'ω = √(g/L)',
                'F = -mg sin(θ)',
                'E = ½mv² + mgh'
            ],
            currentValues: this.parameters
        };
    }

    collectData() {
        if (this.angleHistory.length > 0) {
            const latest = this.angleHistory[this.angleHistory.length - 1];
            const latestEnergy = this.energyHistory[this.energyHistory.length - 1];
            
            this.dataPoints.push({
                time: latest.time,
                angle: latest.angle,
                angularVelocity: this.calculateAngularVelocity(),
                kineticEnergy: latestEnergy.kinetic,
                potentialEnergy: latestEnergy.potential,
                totalEnergy: latestEnergy.total
            });
        }
    }
}