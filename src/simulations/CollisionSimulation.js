import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class CollisionSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            mass1: 2,
            mass2: 1,
            velocity1: 5,
            velocity2: -3,
            restitution: 0.8,
            friction: 0.1
        };

        this.ball1 = null;
        this.ball2 = null;
        this.body1 = null;
        this.body2 = null;
    }

    initialize() {
        if (this.isInitialized) return;
        
        this.physicsEngine.setGravity(0, -9.82, 0);
        this.createBalls();
        this.isInitialized = true;
    }

    createBalls() {
        // Ball 1
        const geometry1 = new THREE.SphereGeometry(0.5, 16, 16);
        const material1 = new THREE.MeshPhongMaterial({ color: 0xff6b6b });
        this.ball1 = new THREE.Mesh(geometry1, material1);
        this.ball1.castShadow = true;
        this.addObject(this.ball1);

        this.body1 = this.physicsEngine.createSphere(0.5, [-3, 2, 0], this.parameters.mass1);
        this.body1.velocity.set(this.parameters.velocity1, 0, 0);
        this.addBody(this.body1);
        this.linkMeshToBody(this.ball1, this.body1);

        // Ball 2
        const geometry2 = new THREE.SphereGeometry(0.3, 16, 16);
        const material2 = new THREE.MeshPhongMaterial({ color: 0x4ecdc4 });
        this.ball2 = new THREE.Mesh(geometry2, material2);
        this.ball2.castShadow = true;
        this.addObject(this.ball2);

        this.body2 = this.physicsEngine.createSphere(0.3, [3, 2, 0], this.parameters.mass2);
        this.body2.velocity.set(this.parameters.velocity2, 0, 0);
        this.addBody(this.body2);
        this.linkMeshToBody(this.ball2, this.body2);

        // Set restitution
        this.physicsEngine.setMaterial(this.body1, 'bouncy');
        this.physicsEngine.setMaterial(this.body2, 'bouncy');
    }

    getControls() {
        return [
            {
                name: 'mass1',
                label: 'Mass 1 (kg)',
                type: 'range',
                min: 0.5,
                max: 5,
                step: 0.1,
                value: this.parameters.mass1
            },
            {
                name: 'mass2',
                label: 'Mass 2 (kg)',
                type: 'range',
                min: 0.5,
                max: 5,
                step: 0.1,
                value: this.parameters.mass2
            },
            {
                name: 'velocity1',
                label: 'Velocity 1 (m/s)',
                type: 'range',
                min: -10,
                max: 10,
                step: 0.5,
                value: this.parameters.velocity1
            },
            {
                name: 'velocity2',
                label: 'Velocity 2 (m/s)',
                type: 'range',
                min: -10,
                max: 10,
                step: 0.5,
                value: this.parameters.velocity2
            }
        ];
    }

    getInfo() {
        return {
            title: 'Collision Dynamics',
            description: 'Demonstration of elastic and inelastic collisions between objects of different masses.',
            equations: [
                'm₁v₁ + m₂v₂ = m₁v₁\' + m₂v₂\' (Conservation of momentum)',
                '½m₁v₁² + ½m₂v₂² = ½m₁v₁\'² + ½m₂v₂\'² (Conservation of energy)',
                'e = (v₂\' - v₁\')/(v₁ - v₂) (Coefficient of restitution)'
            ],
            currentValues: this.parameters
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;
        
        switch (name) {
            case 'mass1':
                if (this.body1) {
                    this.body1.mass = value;
                    this.body1.updateMassProperties();
                }
                break;
            case 'mass2':
                if (this.body2) {
                    this.body2.mass = value;
                    this.body2.updateMassProperties();
                }
                break;
        }
    }
}