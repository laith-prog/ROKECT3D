import * as CANNON from 'cannon-es';
import * as THREE from 'three';

export class PhysicsEngine {
    constructor() {
        this.world = null;
        this.bodies = new Map();
        this.constraints = [];
        this.materials = new Map();
        
        this.timeStep = 1 / 60;
        this.maxSubSteps = 3;
        
        this.init();
    }

    init() {
        // Create physics world
        this.world = new CANNON.World({
            gravity: new CANNON.Vec3(0, -9.82, 0)
        });

        // Configure solver
        this.world.solver.iterations = 10;
        this.world.solver.tolerance = 0.1;

        // Configure broadphase
        this.world.broadphase = new CANNON.NaiveBroadphase();
        this.world.broadphase.useBoundingBoxes = true;

        // Allow sleeping
        this.world.allowSleep = true;

        // Create default materials
        this.createDefaultMaterials();
    }

    createDefaultMaterials() {
        // Default material
        const defaultMaterial = new CANNON.Material('default');
        this.materials.set('default', defaultMaterial);

        // Ground material
        const groundMaterial = new CANNON.Material('ground');
        this.materials.set('ground', groundMaterial);

        // Bouncy material
        const bouncyMaterial = new CANNON.Material('bouncy');
        this.materials.set('bouncy', bouncyMaterial);

        // Ice material (low friction)
        const iceMaterial = new CANNON.Material('ice');
        this.materials.set('ice', iceMaterial);

        // Create contact materials
        const defaultContactMaterial = new CANNON.ContactMaterial(
            defaultMaterial,
            groundMaterial,
            {
                friction: 0.4,
                restitution: 0.3
            }
        );
        this.world.addContactMaterial(defaultContactMaterial);

        const bouncyContactMaterial = new CANNON.ContactMaterial(
            bouncyMaterial,
            groundMaterial,
            {
                friction: 0.4,
                restitution: 0.9
            }
        );
        this.world.addContactMaterial(bouncyContactMaterial);

        const iceContactMaterial = new CANNON.ContactMaterial(
            iceMaterial,
            groundMaterial,
            {
                friction: 0.1,
                restitution: 0.1
            }
        );
        this.world.addContactMaterial(iceContactMaterial);
    }

    step(deltaTime) {
        this.world.step(this.timeStep, deltaTime, this.maxSubSteps);
        this.updateMeshes();
    }

    updateMeshes() {
        this.bodies.forEach((mesh, body) => {
            if (mesh && body) {
                mesh.position.copy(body.position);
                mesh.quaternion.copy(body.quaternion);
            }
        });
    }

    // Body creation methods
    createBox(size, position = [0, 0, 0], mass = 1) {
        const shape = new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2));
        const body = new CANNON.Body({ mass });
        body.addShape(shape);
        body.position.set(...position);
        body.material = this.materials.get('default');
        
        this.world.addBody(body);
        return body;
    }

    createSphere(radius, position = [0, 0, 0], mass = 1) {
        const shape = new CANNON.Sphere(radius);
        const body = new CANNON.Body({ mass });
        body.addShape(shape);
        body.position.set(...position);
        body.material = this.materials.get('default');
        
        this.world.addBody(body);
        return body;
    }

    createCylinder(radiusTop, radiusBottom, height, position = [0, 0, 0], mass = 1) {
        const shape = new CANNON.Cylinder(radiusTop, radiusBottom, height, 8);
        const body = new CANNON.Body({ mass });
        body.addShape(shape);
        body.position.set(...position);
        body.material = this.materials.get('default');
        
        this.world.addBody(body);
        return body;
    }

    createPlane(position = [0, 0, 0], rotation = [0, 0, 0]) {
        const shape = new CANNON.Plane();
        const body = new CANNON.Body({ mass: 0 });
        body.addShape(shape);
        body.position.set(...position);
        body.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), rotation[0]);
        body.material = this.materials.get('ground');
        
        this.world.addBody(body);
        return body;
    }

    // Constraint methods
    createPointToPointConstraint(bodyA, bodyB, pivotA = [0, 0, 0], pivotB = [0, 0, 0]) {
        const constraint = new CANNON.PointToPointConstraint(
            bodyA,
            new CANNON.Vec3(...pivotA),
            bodyB,
            new CANNON.Vec3(...pivotB)
        );
        
        this.world.addConstraint(constraint);
        this.constraints.push(constraint);
        return constraint;
    }

    createDistanceConstraint(bodyA, bodyB, distance, pivotA = [0, 0, 0], pivotB = [0, 0, 0]) {
        const constraint = new CANNON.DistanceConstraint(
            bodyA,
            bodyB,
            distance,
            1000000 // maxForce
        );
        
        this.world.addConstraint(constraint);
        this.constraints.push(constraint);
        return constraint;
    }

    createSpring(bodyA, bodyB, restLength, stiffness, damping, localAnchorA = [0, 0, 0], localAnchorB = [0, 0, 0]) {
        const spring = new CANNON.Spring(bodyA, bodyB, {
            restLength,
            stiffness,
            damping,
            localAnchorA: new CANNON.Vec3(...localAnchorA),
            localAnchorB: new CANNON.Vec3(...localAnchorB)
        });

        // Add spring to world's pre-step event
        this.world.addEventListener('preStep', () => {
            spring.applyForce();
        });

        return spring;
    }

    // Utility methods
    linkMeshToBody(mesh, body) {
        this.bodies.set(body, mesh);
    }

    unlinkMeshFromBody(body) {
        this.bodies.delete(body);
    }

    removeBody(body) {
        this.world.removeBody(body);
        this.unlinkMeshFromBody(body);
    }

    removeConstraint(constraint) {
        this.world.removeConstraint(constraint);
        const index = this.constraints.indexOf(constraint);
        if (index > -1) {
            this.constraints.splice(index, 1);
        }
    }

    setGravity(x, y, z) {
        this.world.gravity.set(x, y, z);
    }

    applyForce(body, force, worldPoint = null) {
        if (worldPoint) {
            body.applyForce(new CANNON.Vec3(...force), new CANNON.Vec3(...worldPoint));
        } else {
            body.applyForce(new CANNON.Vec3(...force));
        }
    }

    applyImpulse(body, impulse, worldPoint = null) {
        if (worldPoint) {
            body.applyImpulse(new CANNON.Vec3(...impulse), new CANNON.Vec3(...worldPoint));
        } else {
            body.applyImpulse(new CANNON.Vec3(...impulse));
        }
    }

    // Ray casting
    raycast(from, to) {
        const result = new CANNON.RaycastResult();
        this.world.raycastClosest(
            new CANNON.Vec3(...from),
            new CANNON.Vec3(...to),
            {},
            result
        );
        return result;
    }

    // Physics properties
    setMaterial(body, materialName) {
        if (this.materials.has(materialName)) {
            body.material = this.materials.get(materialName);
        }
    }

    createCustomMaterial(name, properties = {}) {
        const material = new CANNON.Material(name);
        this.materials.set(name, material);
        
        // Create contact material with ground if properties provided
        if (properties.friction !== undefined || properties.restitution !== undefined) {
            const contactMaterial = new CANNON.ContactMaterial(
                material,
                this.materials.get('ground'),
                {
                    friction: properties.friction || 0.4,
                    restitution: properties.restitution || 0.3
                }
            );
            this.world.addContactMaterial(contactMaterial);
        }
        
        return material;
    }

    // Debug methods
    getBodyCount() {
        return this.world.bodies.length;
    }

    getConstraintCount() {
        return this.constraints.length;
    }

    // Reset and cleanup
    reset() {
        // Remove all bodies
        const bodiesToRemove = [...this.world.bodies];
        bodiesToRemove.forEach(body => {
            if (body.material !== this.materials.get('ground')) {
                this.removeBody(body);
            }
        });

        // Remove all constraints
        const constraintsToRemove = [...this.constraints];
        constraintsToRemove.forEach(constraint => {
            this.removeConstraint(constraint);
        });

        // Reset time
        this.world.time = 0;
    }

    destroy() {
        this.reset();
        this.bodies.clear();
        this.materials.clear();
        this.constraints = [];
        this.world = null;
    }
}