import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';
import { ParticleSystem } from '../effects/ParticleSystem.js';

export class ProjectileMotionSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            initialVelocity: 20,
            launchAngle: 45,
            mass: 1,
            airResistance: 0,
            gravity: 9.82
        };

        this.projectile = null;
        this.projectileBody = null;
        this.trajectory = null;
        this.trajectoryPoints = [];
        this.maxHeight = 0;
        this.range = 0;
        this.flightTime = 0;
        this.startTime = 0;
        
        // Particle system for exhaust
        this.particleSystem = null;
    }

    initialize() {
        if (this.isInitialized) return;

        // Set gravity
        this.physicsEngine.setGravity(0, -this.parameters.gravity, 0);

        // Create projectile
        this.createProjectile();
        
        // Create trajectory visualization
        this.createTrajectoryVisualization();
        
        // Create particle system for exhaust
        this.particleSystem = new ParticleSystem(this.sceneManager.scene);
        
        // Launch projectile
        this.launchProjectile();

        this.isInitialized = true;
        this.startTime = this.animationTime;
    }

    createProjectile() {
        // Create rocket-shaped projectile
        this.projectile = this.createRocketMesh();
        this.projectile.castShadow = true;
        this.addObject(this.projectile);

        // Create physics body (using sphere for simplicity)
        this.projectileBody = this.physicsEngine.createSphere(0.3, [0, 1.5, 0], this.parameters.mass);
        this.addBody(this.projectileBody);
        this.linkMeshToBody(this.projectile, this.projectileBody);

        // Set material properties
        this.physicsEngine.setMaterial(this.projectileBody, 'bouncy');
    }

    createRocketMesh() {
        const rocketGroup = new THREE.Group();

        // Rocket body (main cylinder)
        const bodyGeometry = new THREE.CylinderGeometry(0.15, 0.15, 1.5, 8);
        const bodyMaterial = new THREE.MeshPhongMaterial({ 
            color: 0xcccccc,
            shininess: 100
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 0;
        rocketGroup.add(body);

        // Rocket nose cone
        const noseGeometry = new THREE.ConeGeometry(0.15, 0.5, 8);
        const noseMaterial = new THREE.MeshPhongMaterial({ 
            color: 0xff4444,
            shininess: 100
        });
        const nose = new THREE.Mesh(noseGeometry, noseMaterial);
        nose.position.y = 1;
        rocketGroup.add(nose);

        // Rocket fins
        const finGeometry = new THREE.BoxGeometry(0.05, 0.4, 0.3);
        const finMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x444444,
            shininess: 50
        });

        for (let i = 0; i < 4; i++) {
            const fin = new THREE.Mesh(finGeometry, finMaterial);
            const angle = (i / 4) * Math.PI * 2;
            fin.position.x = Math.cos(angle) * 0.15;
            fin.position.z = Math.sin(angle) * 0.15;
            fin.position.y = -0.5;
            fin.rotation.y = angle;
            rocketGroup.add(fin);
        }

        // Engine nozzle
        const nozzleGeometry = new THREE.CylinderGeometry(0.08, 0.12, 0.3, 8);
        const nozzleMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x333333,
            shininess: 100
        });
        const nozzle = new THREE.Mesh(nozzleGeometry, nozzleMaterial);
        nozzle.position.y = -0.9;
        rocketGroup.add(nozzle);

        // Add flame effect (initially hidden)
        this.createFlameEffect(rocketGroup);

        return rocketGroup;
    }

    createFlameEffect(rocketGroup) {
        // Create flame particles
        const flameGeometry = new THREE.ConeGeometry(0.1, 0.8, 6);
        const flameMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xff6600,
            transparent: true,
            opacity: 0.8
        });
        this.flame = new THREE.Mesh(flameGeometry, flameMaterial);
        this.flame.position.y = -1.5;
        this.flame.visible = false; // Initially hidden
        rocketGroup.add(this.flame);

        // Add inner flame
        const innerFlameGeometry = new THREE.ConeGeometry(0.06, 0.6, 6);
        const innerFlameMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffff00,
            transparent: true,
            opacity: 0.9
        });
        this.innerFlame = new THREE.Mesh(innerFlameGeometry, innerFlameMaterial);
        this.innerFlame.position.y = -1.4;
        this.innerFlame.visible = false; // Initially hidden
        rocketGroup.add(this.innerFlame);
    }

    createTrajectoryVisualization() {
        // Create trajectory line
        const trajectoryGeometry = new THREE.BufferGeometry();
        const trajectoryMaterial = new THREE.LineBasicMaterial({ 
            color: 0x4ecdc4,
            transparent: true,
            opacity: 0.7
        });
        
        this.trajectory = new THREE.Line(trajectoryGeometry, trajectoryMaterial);
        this.addObject(this.trajectory);

        // Calculate theoretical trajectory
        this.calculateTheoreticalTrajectory();
    }

    calculateTheoreticalTrajectory() {
        const points = [];
        const v0 = this.parameters.initialVelocity;
        const angle = this.parameters.launchAngle * Math.PI / 180;
        const g = this.parameters.gravity;

        const v0x = v0 * Math.cos(angle);
        const v0y = v0 * Math.sin(angle);

        // Calculate flight time
        this.flightTime = (2 * v0y) / g;
        
        // Calculate maximum height
        this.maxHeight = (v0y * v0y) / (2 * g);
        
        // Calculate range
        this.range = (v0 * v0 * Math.sin(2 * angle)) / g;

        // Generate trajectory points
        const steps = 100;
        for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * this.flightTime;
            const x = v0x * t;
            const y = v0y * t - 0.5 * g * t * t;
            const z = 0;

            if (y >= 0) {
                points.push(new THREE.Vector3(x, y + 1, z));
            }
        }

        // Update trajectory geometry
        this.trajectory.geometry.setFromPoints(points);
    }

    launchProjectile() {
        const v0 = this.parameters.initialVelocity;
        const angle = this.parameters.launchAngle * Math.PI / 180;

        const vx = v0 * Math.cos(angle);
        const vy = v0 * Math.sin(angle);
        const vz = 0;

        this.projectileBody.velocity.set(vx, vy, vz);
        this.projectileBody.position.set(0, 1, 0);
        this.projectileBody.angularVelocity.set(0, 0, 0);

        // Clear previous trajectory points
        this.trajectoryPoints = [];
    }

    update(deltaTime) {
        super.update(deltaTime);

        if (!this.isInitialized) return;

        // Record trajectory points
        if (this.projectileBody.position.y > 0) {
            this.trajectoryPoints.push({
                position: this.vectorToArray(this.projectileBody.position),
                velocity: this.vectorToArray(this.projectileBody.velocity),
                time: this.animationTime - this.startTime
            });
        }

        // Apply air resistance if enabled
        if (this.parameters.airResistance > 0) {
            this.applyAirResistance();
        }

        // Update flame effects
        this.updateFlameEffects();

        // Update rocket orientation
        this.updateRocketOrientation();

        // Update particle system
        if (this.particleSystem) {
            this.particleSystem.update(deltaTime);
            
            // Emit particles when rocket is firing
            const velocity = this.projectileBody.velocity;
            const speed = this.calculateVelocity(this.projectileBody);
            const isAscending = velocity.y > 0;
            
            if (speed > 1 && isAscending) {
                const exhaustPosition = new THREE.Vector3(
                    this.projectileBody.position.x,
                    this.projectileBody.position.y - 1.5,
                    this.projectileBody.position.z
                );
                
                const exhaustVelocity = new THREE.Vector3(
                    -velocity.x * 0.5,
                    -velocity.y * 0.5 - 5,
                    -velocity.z * 0.5
                );
                
                this.particleSystem.emit(exhaustPosition, exhaustVelocity, 3);
            }
        }

        // Update results
        this.updateResults();
    }

    updateFlameEffects() {
        if (!this.flame || !this.innerFlame) return;

        const velocity = this.projectileBody.velocity;
        const speed = this.calculateVelocity(this.projectileBody);
        const isMoving = speed > 1;
        const isAscending = velocity.y > 0;

        // Show flames only when rocket is moving upward with significant speed
        const showFlame = isMoving && isAscending;
        this.flame.visible = showFlame;
        this.innerFlame.visible = showFlame;

        if (showFlame) {
            // Animate flame size based on speed
            const flameScale = 0.5 + (speed / 20) * 0.5;
            this.flame.scale.set(flameScale, flameScale, flameScale);
            this.innerFlame.scale.set(flameScale, flameScale, flameScale);

            // Add some flickering effect
            const flicker = 0.9 + Math.random() * 0.2;
            this.flame.scale.y *= flicker;
            this.innerFlame.scale.y *= flicker;
        }
    }

    updateRocketOrientation() {
        if (!this.projectile || !this.projectileBody) return;

        const velocity = this.projectileBody.velocity;
        const speed = this.calculateVelocity(this.projectileBody);

        if (speed > 0.1) {
            // Calculate the direction the rocket should point
            const direction = new THREE.Vector3(velocity.x, velocity.y, velocity.z).normalize();
            
            // Create a quaternion to rotate the rocket to face the velocity direction
            const up = new THREE.Vector3(0, 1, 0);
            const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction);
            
            // Apply the rotation to the rocket mesh
            this.projectile.quaternion.copy(quaternion);
        }
    }

    applyAirResistance() {
        const velocity = this.projectileBody.velocity;
        const speed = this.calculateVelocity(this.projectileBody);
        
        if (speed > 0) {
            const dragCoefficient = this.parameters.airResistance;
            const dragMagnitude = dragCoefficient * speed * speed;
            
            const dragForce = {
                x: -dragMagnitude * (velocity.x / speed),
                y: -dragMagnitude * (velocity.y / speed),
                z: -dragMagnitude * (velocity.z / speed)
            };

            this.physicsEngine.applyForce(this.projectileBody, [dragForce.x, dragForce.y, dragForce.z]);
        }
    }

    updateResults() {
        const currentTime = this.animationTime - this.startTime;
        const position = this.projectileBody.position;
        const velocity = this.projectileBody.velocity;

        this.results = {
            currentTime: this.formatNumber(currentTime),
            position: this.formatVector(position),
            velocity: this.formatVector(velocity),
            speed: this.formatNumber(this.calculateVelocity(this.projectileBody)),
            height: this.formatNumber(position.y),
            horizontalDistance: this.formatNumber(position.x),
            kineticEnergy: this.formatNumber(this.calculateKineticEnergy(this.projectileBody)),
            potentialEnergy: this.formatNumber(this.calculatePotentialEnergy(this.projectileBody)),
            theoreticalMaxHeight: this.formatNumber(this.maxHeight),
            theoreticalRange: this.formatNumber(this.range),
            theoreticalFlightTime: this.formatNumber(this.flightTime)
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;

        switch (name) {
            case 'gravity':
                this.physicsEngine.setGravity(0, -value, 0);
                this.calculateTheoreticalTrajectory();
                break;
            case 'mass':
                if (this.projectileBody) {
                    this.projectileBody.mass = value;
                    this.projectileBody.updateMassProperties();
                }
                break;
            case 'initialVelocity':
            case 'launchAngle':
                this.calculateTheoreticalTrajectory();
                break;
        }
    }

    getControls() {
        return [
            {
                name: 'initialVelocity',
                label: 'Initial Velocity (m/s)',
                type: 'range',
                min: 5,
                max: 50,
                step: 1,
                value: this.parameters.initialVelocity
            },
            {
                name: 'launchAngle',
                label: 'Launch Angle (degrees)',
                type: 'range',
                min: 0,
                max: 90,
                step: 1,
                value: this.parameters.launchAngle
            },
            {
                name: 'mass',
                label: 'Mass (kg)',
                type: 'range',
                min: 0.1,
                max: 10,
                step: 0.1,
                value: this.parameters.mass
            },
            {
                name: 'airResistance',
                label: 'Air Resistance',
                type: 'range',
                min: 0,
                max: 0.1,
                step: 0.001,
                value: this.parameters.airResistance
            },
            {
                name: 'gravity',
                label: 'Gravity (m/s²)',
                type: 'range',
                min: 1,
                max: 20,
                step: 0.1,
                value: this.parameters.gravity
            }
        ];
    }

    getInfo() {
        return {
            title: 'Projectile Motion',
            description: 'Simulation of projectile motion under gravity with optional air resistance. The projectile follows a parabolic trajectory.',
            equations: [
                'x(t) = v₀ cos(θ) × t',
                'y(t) = v₀ sin(θ) × t - ½gt²',
                'Range = v₀² sin(2θ) / g',
                'Max Height = v₀² sin²(θ) / (2g)',
                'Flight Time = 2v₀ sin(θ) / g'
            ],
            currentValues: this.parameters
        };
    }

    collectData() {
        if (this.trajectoryPoints.length > 0) {
            const latest = this.trajectoryPoints[this.trajectoryPoints.length - 1];
            this.dataPoints.push({
                time: latest.time,
                x: latest.position[0],
                y: latest.position[1],
                vx: latest.velocity[0],
                vy: latest.velocity[1],
                speed: Math.sqrt(latest.velocity[0] ** 2 + latest.velocity[1] ** 2)
            });
        }
    }
}