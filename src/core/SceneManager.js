import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class SceneManager {
    constructor(container) {
        this.container = container;
        
        // Core Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        // Lighting
        this.ambientLight = null;
        this.directionalLight = null;
        this.pointLights = [];
        
        // Environment
        this.gridHelper = null;
        this.axesHelper = null;
        
        this.init();
    }

    init() {
        this.createScene();
        this.createCamera();
        this.createRenderer();
        this.createControls();
        this.createLighting();
        this.createEnvironment();
        this.handleResize();
    }

    createScene() {
        this.scene = new THREE.Scene();
        
        // Create a space-like background with stars
        this.createStarField();
        
        // Add subtle fog for depth
        this.scene.fog = new THREE.Fog(0x000011, 50, 200);
    }

    createCamera() {
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        this.camera.position.set(10, 10, 10);
        this.camera.lookAt(0, 0, 0);
    }

    createRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        // Enable shadows
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // Enable tone mapping
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        
        // Enable physically correct lights
        this.renderer.physicallyCorrectLights = true;
        
        this.container.appendChild(this.renderer.domElement);
    }

    createControls() {
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 1;
        this.controls.maxDistance = 100;
        this.controls.maxPolarAngle = Math.PI;
    }

    createLighting() {
        // Ambient light
        this.ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(this.ambientLight);

        // Main directional light (sun)
        this.directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
        this.directionalLight.position.set(10, 20, 10);
        this.directionalLight.castShadow = true;
        
        // Configure shadow properties
        this.directionalLight.shadow.mapSize.width = 2048;
        this.directionalLight.shadow.mapSize.height = 2048;
        this.directionalLight.shadow.camera.near = 0.5;
        this.directionalLight.shadow.camera.far = 100;
        this.directionalLight.shadow.camera.left = -20;
        this.directionalLight.shadow.camera.right = 20;
        this.directionalLight.shadow.camera.top = 20;
        this.directionalLight.shadow.camera.bottom = -20;
        
        this.scene.add(this.directionalLight);

        // Add some colored point lights for atmosphere
        const colors = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0xf9ca24];
        const positions = [
            [15, 5, 15],
            [-15, 5, 15],
            [15, 5, -15],
            [-15, 5, -15]
        ];

        colors.forEach((color, index) => {
            const light = new THREE.PointLight(color, 0.3, 30);
            light.position.set(...positions[index]);
            this.pointLights.push(light);
            this.scene.add(light);
        });
    }

    createEnvironment() {
        // Grid helper
        this.gridHelper = new THREE.GridHelper(50, 50, 0x444444, 0x222222);
        this.scene.add(this.gridHelper);

        // Axes helper
        this.axesHelper = new THREE.AxesHelper(5);
        this.scene.add(this.axesHelper);

        // Create a more detailed ground
        this.createGround();
        
        // Add launch pad for rockets
        this.createLaunchPad();
    }

    createStarField() {
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 2,
            transparent: true,
            opacity: 0.8
        });

        const starsVertices = [];
        for (let i = 0; i < 1000; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starsVertices.push(x, y, z);
        }

        starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
        const stars = new THREE.Points(starsGeometry, starsMaterial);
        this.scene.add(stars);

        // Create a gradient background
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext('2d');
        
        const gradient = context.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0, '#000033');
        gradient.addColorStop(0.5, '#000011');
        gradient.addColorStop(1, '#000000');
        
        context.fillStyle = gradient;
        context.fillRect(0, 0, 512, 512);
        
        const texture = new THREE.CanvasTexture(canvas);
        this.scene.background = texture;
    }

    createGround() {
        // Main ground plane
        const groundGeometry = new THREE.PlaneGeometry(100, 100, 10, 10);
        const groundMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x2a4d3a,
            transparent: false
        });
        
        // Add some noise to the ground vertices for terrain effect
        const positions = groundGeometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const y = Math.random() * 0.2;
            positions.setY(i, y);
        }
        positions.needsUpdate = true;
        groundGeometry.computeVertexNormals();
        
        this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.position.y = 0;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);
        
        // Add some rocks/obstacles
        this.addGroundDetails();
    }

    // Method to get ground reference for physics
    getGround() {
        return this.ground;
    }

    createLaunchPad() {
        // Launch pad base
        const padGeometry = new THREE.CylinderGeometry(3, 3, 0.2, 16);
        const padMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x666666,
            shininess: 100
        });
        const launchPad = new THREE.Mesh(padGeometry, padMaterial);
        launchPad.position.set(0, 0.1, 0);
        launchPad.receiveShadow = true;
        launchPad.castShadow = true;
        this.scene.add(launchPad);

        // Launch pad tower
        const towerGeometry = new THREE.CylinderGeometry(0.1, 0.1, 8, 8);
        const towerMaterial = new THREE.MeshPhongMaterial({ color: 0x888888 });
        const tower = new THREE.Mesh(towerGeometry, towerMaterial);
        tower.position.set(2.5, 4, 0);
        tower.castShadow = true;
        this.scene.add(tower);

        // Add some details to the launch pad
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const x = Math.cos(angle) * 2.5;
            const z = Math.sin(angle) * 2.5;
            
            const supportGeometry = new THREE.BoxGeometry(0.2, 1, 0.2);
            const support = new THREE.Mesh(supportGeometry, towerMaterial);
            support.position.set(x, 0.5, z);
            support.castShadow = true;
            this.scene.add(support);
        }
    }

    addGroundDetails() {
        // Add some rocks and details
        for (let i = 0; i < 20; i++) {
            const rockGeometry = new THREE.DodecahedronGeometry(
                Math.random() * 0.5 + 0.2,
                0
            );
            const rockMaterial = new THREE.MeshLambertMaterial({ 
                color: new THREE.Color().setHSL(0.1, 0.2, Math.random() * 0.3 + 0.2)
            });
            const rock = new THREE.Mesh(rockGeometry, rockMaterial);
            
            rock.position.set(
                (Math.random() - 0.5) * 80,
                Math.random() * 0.5,
                (Math.random() - 0.5) * 80
            );
            
            rock.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            
            rock.castShadow = true;
            rock.receiveShadow = true;
            this.scene.add(rock);
        }
    }

    handleResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }

    render() {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    // Utility methods for simulations
    addObject(object) {
        this.scene.add(object);
    }

    removeObject(object) {
        this.scene.remove(object);
    }

    clearObjects() {
        const objectsToRemove = [];
        this.scene.traverse((child) => {
            if (child.userData.isSimulationObject) {
                objectsToRemove.push(child);
            }
        });
        
        objectsToRemove.forEach(obj => {
            this.scene.remove(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) {
                    obj.material.forEach(mat => mat.dispose());
                } else {
                    obj.material.dispose();
                }
            }
        });
    }

    setCameraPosition(x, y, z) {
        this.camera.position.set(x, y, z);
    }

    setCameraTarget(x, y, z) {
        this.controls.target.set(x, y, z);
        this.controls.update();
    }

    setBackground(color) {
        this.scene.background = new THREE.Color(color);
    }

    toggleGrid(visible) {
        this.gridHelper.visible = visible;
    }

    toggleAxes(visible) {
        this.axesHelper.visible = visible;
    }

    destroy() {
        // Dispose of geometries and materials
        this.scene.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(mat => mat.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });

        // Remove renderer from DOM
        if (this.renderer.domElement.parentNode) {
            this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
        }

        // Dispose renderer
        this.renderer.dispose();

        // Dispose controls
        this.controls.dispose();
    }
}