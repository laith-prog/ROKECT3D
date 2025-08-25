import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import Stats from 'stats.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { SimulationManager } from './simulations/SimulationManager.js';
import { UIController } from './ui/UIController.js';
import { SceneManager } from './core/SceneManager.js';

class PhysicsApp {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.loadingElement = document.getElementById('loading');
        
        // Core components
        this.sceneManager = null;
        this.physicsEngine = null;
        this.simulationManager = null;
        this.uiController = null;
        this.stats = null;
        
        // Animation
        this.animationId = null;
        this.clock = new THREE.Clock();
        this.isPlaying = false;
        
        this.init();
    }

    async init() {
        try {
            // Initialize stats
            this.initStats();
            
            // Initialize core systems
            this.sceneManager = new SceneManager(this.container);
            this.physicsEngine = new PhysicsEngine();
            
            // Initialize simulation manager
            this.simulationManager = new SimulationManager(
                this.sceneManager,
                this.physicsEngine
            );
            
            // Initialize UI controller
            this.uiController = new UIController(this.simulationManager);
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Start the application
            this.start();
            
            // Hide loading screen
            this.loadingElement.style.display = 'none';
            
        } catch (error) {
            console.error('Failed to initialize physics application:', error);
            this.showError('Failed to load application. Please refresh the page.');
        }
    }

    initStats() {
        this.stats = new Stats();
        this.stats.showPanel(0); // 0: fps, 1: ms, 2: mb, 3+: custom
        document.getElementById('stats').appendChild(this.stats.dom);
    }

    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => {
            this.sceneManager.handleResize();
        });

        // Play/Pause button
        document.getElementById('play-pause').addEventListener('click', () => {
            this.togglePlayPause();
        });

        // Reset button
        document.getElementById('reset').addEventListener('click', () => {
            this.reset();
        });

        // Export button
        document.getElementById('export').addEventListener('click', () => {
            this.exportData();
        });

        // Simulation selector
        document.getElementById('simulation-select').addEventListener('change', (e) => {
            this.simulationManager.switchSimulation(e.target.value);
        });
    }

    start() {
        this.isPlaying = true;
        this.animate();
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        this.stats.begin();
        
        const deltaTime = this.clock.getDelta();
        
        if (this.isPlaying) {
            // Update physics
            this.physicsEngine.step(deltaTime);
            
            // Update current simulation
            this.simulationManager.update(deltaTime);
        }
        
        // Render scene
        this.sceneManager.render();
        
        this.stats.end();
    }

    togglePlayPause() {
        this.isPlaying = !this.isPlaying;
        const button = document.getElementById('play-pause');
        button.textContent = this.isPlaying ? 'Pause' : 'Play';
    }

    reset() {
        // Pause the simulation first
        this.isPlaying = false;
        const button = document.getElementById('play-pause');
        button.textContent = 'Play';
        
        // Reset the simulation
        this.simulationManager.reset();
        
        // Reset the clock
        this.clock.start();
        
        // Restart the simulation
        setTimeout(() => {
            this.isPlaying = true;
            button.textContent = 'Pause';
        }, 100);
    }

    exportData() {
        const data = this.simulationManager.exportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `physics-simulation-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }

    showError(message) {
        this.loadingElement.innerHTML = `
            <div style="color: #ff6b6b;">
                <h3>Error</h3>
                <p>${message}</p>
            </div>
        `;
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.sceneManager?.destroy();
        this.physicsEngine?.destroy();
        this.simulationManager?.destroy();
        this.uiController?.destroy();
    }
}

// Initialize the application when the page loads
window.addEventListener('load', () => {
    new PhysicsApp();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.physicsApp) {
        window.physicsApp.destroy();
    }
});