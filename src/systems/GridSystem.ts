import * as THREE from 'three';
import { AssetLoader } from '../core/AssetLoader';

export class GridSystem {
    private scene: THREE.Scene;
    private camera: THREE.Camera;
    private raycaster: THREE.Raycaster;
    private mouse: THREE.Vector2;

    private previewMesh!: THREE.Mesh;
    private planeHelper!: THREE.Mesh; 

    private placementState: Map<string, { type: string; mesh: THREE.Mesh }> = new Map();

    constructor(scene: THREE.Scene, camera: THREE.Camera) {
        this.scene = scene;
        this.camera = camera;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.initIntersectionPlane();
        this.initPreviewMesh();
        this.setupEvents();
    }

    private initIntersectionPlane() {
        const geometry = new THREE.PlaneGeometry(30, 30);
        geometry.rotateX(-Math.PI / 2); 

        const material = new THREE.MeshBasicMaterial({ visible: false }); 
        this.planeHelper = new THREE.Mesh(geometry, material);
        this.scene.add(this.planeHelper);
    }

    private initPreviewMesh() {
        const geometry = new THREE.BoxGeometry(0.9, 0.9, 0.9); 
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ffcc,
            transparent: true,
            opacity: 0.4,
            wireframe: false
        });
        this.previewMesh = new THREE.Mesh(geometry, material);
        this.previewMesh.position.set(0, 0.45, 0);
        this.scene.add(this.previewMesh);
    }

    private setupEvents() {
        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('click', this.onMouseClick.bind(this));
    }

    private onMouseMove(event: MouseEvent) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        this.updatePreviewPosition();
    }

    private updatePreviewPosition() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObject(this.planeHelper);

        if (intersects.length > 0) {
            const point = intersects[0].point;

            const snapX = Math.round(point.x);
            const snapZ = Math.round(point.z);

            if (Math.abs(snapX) <= 15 && Math.abs(snapZ) <= 15) {
                this.previewMesh.position.x = snapX;
                this.previewMesh.position.z = snapZ;

                const key = `${snapX},${snapZ}`;
                if (this.placementState.has(key)) {
                    (this.previewMesh.material as THREE.MeshBasicMaterial).color.setHex(0xff3366);
                } else {
                    (this.previewMesh.material as THREE.MeshBasicMaterial).color.setHex(0x00ffcc);
                }
            }
        }
    }

    private async onMouseClick() {
        const x = this.previewMesh.position.x;
        const z = this.previewMesh.position.z;
        const key = `${x},${z}`;

        if (!this.placementState.has(key)) {
            try {
                const buildingModel = await AssetLoader.loadModel('/assets/building.glb');

                buildingModel.position.set(x, 0, z); 

                this.scene.add(buildingModel);

                this.placementState.set(key, {
                    type: 'building',
                    mesh: buildingModel as any 
                });

                console.log(`Model 3D sukses dibangun di: [${x}, ${z}]`);
            } catch (error) {
                console.error("Gagal memuat model 3D gedung:", error);
            }
        }
    }

    public getPlacementState(): Map<string, { type: string; mesh: THREE.Mesh }> {
        return this.placementState;
    }
}