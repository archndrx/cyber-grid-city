import * as THREE from 'three';
import { GridSystem } from '../systems/GridSystem';
import { VehicleSystem } from '../systems/VehicleSystem'; 

export class SceneManager {
    private scene!: THREE.Scene;
    private camera!: THREE.OrthographicCamera;
    private renderer!: THREE.WebGLRenderer;
    private gridHelper!: THREE.GridHelper;

    private gridSystem!: GridSystem;
    private vehicleSystem!: VehicleSystem;

    constructor() {
        this.initScene();
        this.initCamera();
        this.initRenderer();
        this.initLights();
        this.initGrid();

        this.gridSystem = new GridSystem(this.scene, this.camera);

        this.vehicleSystem = new VehicleSystem(this.scene, () => this.gridSystem.getPlacementState());

        this.setupEventListeners();
        this.animate();
    }

    private initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#0b0f19');
    }

    private initCamera() {
        const aspect = window.innerWidth / window.innerHeight;
        const d = 20;
        this.camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 1000);
        this.camera.position.set(20, 20, 20);
        this.camera.lookAt(0, 0, 0);
    }

    private initRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);
    }

    private initLights() {
        const ambientLight = new THREE.AmbientLight('#ffffff', 0.8);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight('#ffffff', 1.2);
        dirLight.position.set(10, 20, 10);
        this.scene.add(dirLight);
    }

    private initGrid() {
        this.gridHelper = new THREE.GridHelper(30, 30, '#3f5efb', '#1f293d');
        this.scene.add(this.gridHelper);
    }

    private setupEventListeners() {
        window.addEventListener('resize', () => {
            const aspect = window.innerWidth / window.innerHeight;
            const d = 20;
            this.camera.left = -d * aspect; this.camera.right = d * aspect;
            this.camera.top = d; this.camera.bottom = -d;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.addEventListener('click', () => {
            if (this.vehicleSystem) {
                this.vehicleSystem.calculateNewRoute();
            }
        });
    }

    private animate = () => {
        requestAnimationFrame(this.animate);

        if (this.vehicleSystem) {
            this.vehicleSystem.update();
        }

        this.renderer.render(this.scene, this.camera);
    };
}