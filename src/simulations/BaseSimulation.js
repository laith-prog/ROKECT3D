export class BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        this.sceneManager = sceneManager;
        this.physicsEngine = physicsEngine;
        
        this.objects = [];
        this.bodies = [];
        this.constraints = [];
        this.parameters = {};
        this.results = {};
        this.isInitialized = false;
        
        this.animationTime = 0;
        this.dataPoints = [];
    }

    // Abstract methods to be implemented by subclasses
    initialize() {
        throw new Error('initialize() must be implemented by subclass');
    }

    update(deltaTime) {
        this.animationTime += deltaTime;
        this.collectData();
    }

    reset() {
        this.cleanup();
        this.animationTime = 0;
        this.dataPoints = [];
        this.results = {};
        this.initialize();
    }

    cleanup() {
        // Remove all objects from scene
        this.objects.forEach(obj => {
            this.sceneManager.removeObject(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) {
                    obj.material.forEach(mat => mat.dispose());
                } else {
                    obj.material.dispose();
                }
            }
        });

        // Remove all bodies from physics world
        this.bodies.forEach(body => {
            this.physicsEngine.removeBody(body);
        });

        // Remove all constraints
        this.constraints.forEach(constraint => {
            this.physicsEngine.removeConstraint(constraint);
        });

        // Cleanup particle system if it exists
        if (this.particleSystem) {
            this.particleSystem.destroy();
            this.particleSystem = null;
        }

        this.objects = [];
        this.bodies = [];
        this.constraints = [];
        this.isInitialized = false;
    }

    // Utility methods
    addObject(object) {
        object.userData.isSimulationObject = true;
        this.objects.push(object);
        this.sceneManager.addObject(object);
    }

    addBody(body) {
        this.bodies.push(body);
        return body;
    }

    addConstraint(constraint) {
        this.constraints.push(constraint);
        return constraint;
    }

    linkMeshToBody(mesh, body) {
        this.physicsEngine.linkMeshToBody(mesh, body);
    }

    // Data collection
    collectData() {
        // Override in subclasses to collect specific data
    }

    // Parameter management
    updateParameter(name, value) {
        if (this.parameters.hasOwnProperty(name)) {
            this.parameters[name] = value;
            this.onParameterChange(name, value);
        }
    }

    onParameterChange(name, value) {
        // Override in subclasses to handle parameter changes
    }

    getParameters() {
        return { ...this.parameters };
    }

    getResults() {
        return { ...this.results };
    }

    // Control interface
    getControls() {
        // Override in subclasses to return control definitions
        return [];
    }

    // Information interface
    getInfo() {
        return {
            title: 'Base Simulation',
            description: 'Base simulation class',
            equations: [],
            currentValues: this.parameters
        };
    }

    // Mathematical utilities
    calculateDistance(pos1, pos2) {
        const dx = pos1.x - pos2.x;
        const dy = pos1.y - pos2.y;
        const dz = pos1.z - pos2.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    calculateVelocity(body) {
        const vel = body.velocity;
        return Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
    }

    calculateKineticEnergy(body) {
        const velocity = this.calculateVelocity(body);
        return 0.5 * body.mass * velocity * velocity;
    }

    calculatePotentialEnergy(body, height = null) {
        const h = height !== null ? height : body.position.y;
        return body.mass * Math.abs(this.physicsEngine.world.gravity.y) * h;
    }

    // Vector utilities
    vectorToArray(vector) {
        return [vector.x, vector.y, vector.z];
    }

    arrayToVector(array) {
        return { x: array[0], y: array[1], z: array[2] };
    }

    // Animation helpers
    lerp(start, end, factor) {
        return start + (end - start) * factor;
    }

    easeInOut(t) {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }

    // Formatting utilities
    formatNumber(num, decimals = 2) {
        return Number(num).toFixed(decimals);
    }

    formatVector(vector, decimals = 2) {
        return `(${this.formatNumber(vector.x, decimals)}, ${this.formatNumber(vector.y, decimals)}, ${this.formatNumber(vector.z, decimals)})`;
    }
}