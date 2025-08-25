import { ProjectileMotionSimulation } from './ProjectileMotionSimulation.js';
import { PendulumSimulation } from './PendulumSimulation.js';
import { SpringSystemSimulation } from './SpringSystemSimulation.js';
import { WaveSimulation } from './WaveSimulation.js';
import { ParticleSystemSimulation } from './ParticleSystemSimulation.js';
import { CollisionSimulation } from './CollisionSimulation.js';
import { GravitySimulation } from './GravitySimulation.js';
import { ElectromagneticSimulation } from './ElectromagneticSimulation.js';

export class SimulationManager {
    constructor(sceneManager, physicsEngine) {
        this.sceneManager = sceneManager;
        this.physicsEngine = physicsEngine;
        
        this.simulations = new Map();
        this.currentSimulation = null;
        this.currentSimulationType = null;
        
        this.initializeSimulations();
    }

    initializeSimulations() {
        // Create physics ground plane
        this.createPhysicsGround();
        
        // Register all available simulations
        this.simulations.set('projectile', new ProjectileMotionSimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('pendulum', new PendulumSimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('springs', new SpringSystemSimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('waves', new WaveSimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('particles', new ParticleSystemSimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('collision', new CollisionSimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('gravity', new GravitySimulation(this.sceneManager, this.physicsEngine));
        this.simulations.set('electromagnetic', new ElectromagneticSimulation(this.sceneManager, this.physicsEngine));

        // Start with projectile motion
        this.switchSimulation('projectile');
    }

    createPhysicsGround() {
        // Create invisible physics ground plane
        this.groundBody = this.physicsEngine.createPlane([0, 0, 0], [-Math.PI / 2, 0, 0]);
        this.groundBody.material = this.physicsEngine.materials.get('ground');
    }

    switchSimulation(type) {
        if (this.currentSimulation) {
            this.currentSimulation.cleanup();
        }

        if (this.simulations.has(type)) {
            this.currentSimulation = this.simulations.get(type);
            this.currentSimulationType = type;
            this.currentSimulation.initialize();
            this.updateSimulationInfo();
        } else {
            console.warn(`Simulation type '${type}' not found`);
        }
    }

    update(deltaTime) {
        if (this.currentSimulation) {
            this.currentSimulation.update(deltaTime);
        }
    }

    reset() {
        if (this.currentSimulation) {
            this.currentSimulation.reset();
        }
    }

    getControls() {
        if (this.currentSimulation) {
            return this.currentSimulation.getControls();
        }
        return [];
    }

    updateParameter(name, value) {
        if (this.currentSimulation) {
            this.currentSimulation.updateParameter(name, value);
        }
    }

    exportData() {
        const data = {
            simulationType: this.currentSimulationType,
            timestamp: new Date().toISOString(),
            parameters: {},
            results: {}
        };

        if (this.currentSimulation) {
            data.parameters = this.currentSimulation.getParameters();
            data.results = this.currentSimulation.getResults();
        }

        return data;
    }

    updateSimulationInfo() {
        const infoElement = document.getElementById('simulation-info');
        if (this.currentSimulation && infoElement) {
            const info = this.currentSimulation.getInfo();
            infoElement.innerHTML = `
                <h4>${info.title}</h4>
                <p>${info.description}</p>
                <div class="equations">
                    <strong>Key Equations:</strong>
                    <ul>
                        ${info.equations.map(eq => `<li>${eq}</li>`).join('')}
                    </ul>
                </div>
                <div class="parameters">
                    <strong>Current Values:</strong>
                    <ul>
                        ${Object.entries(info.currentValues).map(([key, value]) => 
                            `<li>${key}: ${value}</li>`
                        ).join('')}
                    </ul>
                </div>
            `;
        }
    }

    getCurrentSimulation() {
        return this.currentSimulation;
    }

    getCurrentSimulationType() {
        return this.currentSimulationType;
    }

    getAvailableSimulations() {
        return Array.from(this.simulations.keys());
    }

    destroy() {
        this.simulations.forEach(simulation => {
            simulation.cleanup();
        });
        this.simulations.clear();
        this.currentSimulation = null;
    }
}