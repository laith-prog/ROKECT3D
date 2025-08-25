import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class SpringSystemSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            springConstant: 50,
            mass: 1,
            damping: 0.1,
            initialDisplacement: 2,
            gravity: 9.82,
            restLength: 3
        };

        this.mass = null;
        this.massBody = null;
        this.anchorBody = null;
        this.spring = null;
        this.springVisual = null;
        this.anchor = null;
        
        this.displacementHistory = [];
        this.velocityHistory = [];
        this.forceHistory = [];
    }

    initialize() {
        if (this.isInitialized) return;

        // Set gravity
        this.physicsEngine.setGravity(0, -this.parameters.gravity, 0);

        // Create components
        this.createAnchor();
        this.createMass();
        this.createSpringVisual();
        this.createSpringPhysics();
        
        // Set initial position
        this.setInitialPosition();

        this.isInitialized = true;
    }

    createAnchor() {
        // Visual anchor
        const anchorGeometry = new THREE.BoxGeometry(1, 0.2, 1);
        const anchorMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x666666,
            shininess: 100
        });
        this.anchor = new THREE.Mesh(anchorGeometry, anchorMaterial);
        this.anchor.position.set(0, 8, 0);
        this.addObject(this.anchor);

        // Physics anchor (static body)
        this.anchorBody = this.physicsEngine.createBox(
            { x: 1, y: 0.2, z: 1 }, 
            [0, 8, 0], 
            0
        );
        this.addBody(this.anchorBody);
        this.linkMeshToBody(this.anchor, this.anchorBody);
    }

    createMass() {
        // Visual mass
        const massGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
        const massMaterial = new THREE.MeshPhongMaterial({ 
            color: 0xff6b6b,
            shininess: 100
        });
        this.mass = new THREE.Mesh(massGeometry, massMaterial);
        this.mass.castShadow = true;
        this.addObject(this.mass);

        // Physics body
        this.massBody = this.physicsEngine.createBox(
            { x: 0.8, y: 0.8, z: 0.8 }, 
            [0, 5, 0], 
            this.parameters.mass
        );
        this.addBody(this.massBody);
        this.linkMeshToBody(this.mass, this.massBody);
    }

    createSpringVisual() {
        // Create spring visualization using a helix
        const springGeometry = new THREE.BufferGeometry();
        const springMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4ecdc4,
            linewidth: 2
        });
        
        this.springVisual = new THREE.Line(springGeometry, springMaterial);
        this.addObject(this.springVisual);
    }

    createSpringPhysics() {
        // Create spring constraint
        this.spring = this.physicsEngine.createSpring(
            this.anchorBody,
            this.massBody,
            this.parameters.restLength,
            this.parameters.springConstant,
            this.parameters.damping,
            [0, -0.1, 0], // anchor point on anchor body
            [0, 0.4, 0]   // anchor point on mass body
        );
    }

    setInitialPosition() {
        const initialY = 8 - this.parameters.restLength - this.parameters.initialDisplacement;
        this.massBody.position.set(0, initialY, 0);
        this.massBody.velocity.set(0, 0, 0);
        this.massBody.angularVelocity.set(0, 0, 0);
    }

    update(deltaTime) {
        super.update(deltaTime);

        if (!this.isInitialized) return;

        // Update spring visualization
        this.updateSpringVisualization();
        
        // Calculate displacement from equilibrium
        const equilibriumY = 8 - this.parameters.restLength - (this.parameters.mass * this.parameters.gravity / this.parameters.springConstant);
        const displacement = this.massBody.position.y - equilibriumY;
        
        // Record data
        this.displacementHistory.push({
            time: this.animationTime,
            displacement: displacement
        });

        this.velocityHistory.push({
            time: this.animationTime,
            velocity: this.massBody.velocity.y
        });

        // Calculate spring force
        const currentLength = this.calculateCurrentLength();
        const extension = currentLength - this.parameters.restLength;
        const springForce = -this.parameters.springConstant * extension;
        
        this.forceHistory.push({
            time: this.animationTime,
            springForce: springForce,
            gravitationalForce: -this.parameters.mass * this.parameters.gravity,
            netForce: springForce - this.parameters.mass * this.parameters.gravity
        });

        // Keep history manageable
        if (this.displacementHistory.length > 1000) {
            this.displacementHistory.shift();
            this.velocityHistory.shift();
            this.forceHistory.shift();
        }

        // Update results
        this.updateResults();
    }

    updateSpringVisualization() {
        const anchorPos = this.anchorBody.position;
        const massPos = this.massBody.position;
        
        // Create helix points for spring visualization
        const points = [];
        const coils = 10;
        const radius = 0.2;
        const segments = coils * 8;
        
        const startY = anchorPos.y - 0.1;
        const endY = massPos.y + 0.4;
        const totalHeight = startY - endY;
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const angle = t * coils * 2 * Math.PI;
            const y = startY - t * totalHeight;
            const x = radius * Math.cos(angle);
            const z = radius * Math.sin(angle);
            
            points.push(new THREE.Vector3(x, y, z));
        }
        
        this.springVisual.geometry.setFromPoints(points);
    }

    calculateCurrentLength() {
        const anchorPos = this.anchorBody.position;
        const massPos = this.massBody.position;
        
        const dx = massPos.x - anchorPos.x;
        const dy = (massPos.y + 0.4) - (anchorPos.y - 0.1);
        const dz = massPos.z - anchorPos.z;
        
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    calculateNaturalFrequency() {
        return Math.sqrt(this.parameters.springConstant / this.parameters.mass) / (2 * Math.PI);
    }

    calculateDampingRatio() {
        const criticalDamping = 2 * Math.sqrt(this.parameters.springConstant * this.parameters.mass);
        return this.parameters.damping / criticalDamping;
    }

    updateResults() {
        const equilibriumY = 8 - this.parameters.restLength - (this.parameters.mass * this.parameters.gravity / this.parameters.springConstant);
        const displacement = this.massBody.position.y - equilibriumY;
        const velocity = this.massBody.velocity.y;
        const currentLength = this.calculateCurrentLength();
        const extension = currentLength - this.parameters.restLength;
        const springForce = -this.parameters.springConstant * extension;
        const naturalFreq = this.calculateNaturalFrequency();
        const dampingRatio = this.calculateDampingRatio();

        this.results = {
            displacement: this.formatNumber(displacement),
            velocity: this.formatNumber(velocity),
            currentLength: this.formatNumber(currentLength),
            extension: this.formatNumber(extension),
            springForce: this.formatNumber(springForce),
            naturalFrequency: this.formatNumber(naturalFreq),
            dampingRatio: this.formatNumber(dampingRatio),
            kineticEnergy: this.formatNumber(this.calculateKineticEnergy(this.massBody)),
            potentialEnergy: this.formatNumber(0.5 * this.parameters.springConstant * extension * extension),
            position: this.formatVector(this.massBody.position)
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;

        switch (name) {
            case 'gravity':
                this.physicsEngine.setGravity(0, -value, 0);
                break;
            case 'mass':
                if (this.massBody) {
                    this.massBody.mass = value;
                    this.massBody.updateMassProperties();
                }
                break;
            case 'springConstant':
            case 'damping':
            case 'restLength':
                // Spring properties changed - need to recreate spring
                if (this.spring) {
                    // Remove old spring
                    this.physicsEngine.world.removeEventListener('preStep', this.spring.applyForce);
                    
                    // Create new spring
                    this.spring = this.physicsEngine.createSpring(
                        this.anchorBody,
                        this.massBody,
                        this.parameters.restLength,
                        this.parameters.springConstant,
                        this.parameters.damping,
                        [0, -0.1, 0],
                        [0, 0.4, 0]
                    );
                }
                break;
            case 'initialDisplacement':
                this.setInitialPosition();
                break;
        }
    }

    getControls() {
        return [
            {
                name: 'springConstant',
                label: 'Spring Constant (N/m)',
                type: 'range',
                min: 10,
                max: 200,
                step: 5,
                value: this.parameters.springConstant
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
                name: 'damping',
                label: 'Damping',
                type: 'range',
                min: 0,
                max: 2,
                step: 0.01,
                value: this.parameters.damping
            },
            {
                name: 'initialDisplacement',
                label: 'Initial Displacement (m)',
                type: 'range',
                min: -3,
                max: 3,
                step: 0.1,
                value: this.parameters.initialDisplacement
            },
            {
                name: 'restLength',
                label: 'Rest Length (m)',
                type: 'range',
                min: 1,
                max: 6,
                step: 0.1,
                value: this.parameters.restLength
            },
            {
                name: 'gravity',
                label: 'Gravity (m/s²)',
                type: 'range',
                min: 0,
                max: 20,
                step: 0.1,
                value: this.parameters.gravity
            }
        ];
    }

    getInfo() {
        return {
            title: 'Spring-Mass System',
            description: 'A mass attached to a spring exhibits simple harmonic motion. The system demonstrates the relationship between spring constant, mass, and oscillation frequency.',
            equations: [
                'F = -kx (Hooke\'s Law)',
                'ω = √(k/m) (Natural frequency)',
                'T = 2π√(m/k) (Period)',
                'x(t) = A cos(ωt + φ)',
                'E = ½kx² + ½mv²'
            ],
            currentValues: this.parameters
        };
    }

    collectData() {
        if (this.displacementHistory.length > 0) {
            const latestDisp = this.displacementHistory[this.displacementHistory.length - 1];
            const latestVel = this.velocityHistory[this.velocityHistory.length - 1];
            const latestForce = this.forceHistory[this.forceHistory.length - 1];
            
            this.dataPoints.push({
                time: latestDisp.time,
                displacement: latestDisp.displacement,
                velocity: latestVel.velocity,
                springForce: latestForce.springForce,
                netForce: latestForce.netForce,
                kineticEnergy: this.calculateKineticEnergy(this.massBody),
                potentialEnergy: 0.5 * this.parameters.springConstant * latestDisp.displacement * latestDisp.displacement
            });
        }
    }
}