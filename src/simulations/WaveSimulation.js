import * as THREE from 'three';
import { BaseSimulation } from './BaseSimulation.js';

export class WaveSimulation extends BaseSimulation {
    constructor(sceneManager, physicsEngine) {
        super(sceneManager, physicsEngine);
        
        this.parameters = {
            amplitude: 2,
            frequency: 0.5,
            wavelength: 8,
            speed: 4,
            damping: 0.01
        };

        this.waveGeometry = null;
        this.waveMesh = null;
        this.particles = [];
    }

    initialize() {
        if (this.isInitialized) return;

        this.createWaveVisualization();
        this.isInitialized = true;
    }

    createWaveVisualization() {
        // Create wave surface
        const geometry = new THREE.PlaneGeometry(20, 20, 50, 50);
        const material = new THREE.MeshPhongMaterial({ 
            color: 0x4ecdc4,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide,
            wireframe: false
        });
        
        this.waveMesh = new THREE.Mesh(geometry, material);
        this.waveMesh.rotation.x = -Math.PI / 2;
        this.addObject(this.waveMesh);
        
        this.waveGeometry = geometry;
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.isInitialized) return;
        
        this.updateWave();
    }

    updateWave() {
        const positions = this.waveGeometry.attributes.position;
        const time = this.animationTime;
        
        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i);
            const z = positions.getZ(i);
            
            // Wave equation: y = A * sin(kx - ωt)
            const k = 2 * Math.PI / this.parameters.wavelength;
            const omega = 2 * Math.PI * this.parameters.frequency;
            const y = this.parameters.amplitude * Math.sin(k * x - omega * time);
            
            positions.setY(i, y);
        }
        
        positions.needsUpdate = true;
        this.waveGeometry.computeVertexNormals();
    }

    getControls() {
        return [
            {
                name: 'amplitude',
                label: 'Amplitude',
                type: 'range',
                min: 0.1,
                max: 5,
                step: 0.1,
                value: this.parameters.amplitude
            },
            {
                name: 'frequency',
                label: 'Frequency (Hz)',
                type: 'range',
                min: 0.1,
                max: 2,
                step: 0.1,
                value: this.parameters.frequency
            },
            {
                name: 'wavelength',
                label: 'Wavelength',
                type: 'range',
                min: 2,
                max: 20,
                step: 0.5,
                value: this.parameters.wavelength
            }
        ];
    }

    getInfo() {
        return {
            title: 'Wave Propagation',
            description: 'Visualization of wave propagation showing amplitude, frequency, and wavelength relationships.',
            equations: [
                'y(x,t) = A sin(kx - ωt)',
                'v = fλ (wave speed)',
                'k = 2π/λ (wave number)',
                'ω = 2πf (angular frequency)'
            ],
            currentValues: this.parameters
        };
    }

    onParameterChange(name, value) {
        this.parameters[name] = value;
    }
}