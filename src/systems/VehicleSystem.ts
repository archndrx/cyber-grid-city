import * as THREE from 'three';
import { Pathfinding } from './Pathfinding';
import { AssetLoader } from '../core/AssetLoader';

export class VehicleSystem {
    private scene: THREE.Scene;
    private gridStateProvider: () => Map<string, any>;

    private vehicleMesh!: THREE.Object3D; 
    private currentPath: { x: number; z: number }[] = [];
    private currentWaypointIndex = 0;
    private speed = 0.08;

    private startPosition = { x: -5, z: -5 };
    private deliveryTarget = { x: 5, z: 5 };

    private isReady = false;

    constructor(scene: THREE.Scene, getGridState: () => Map<string, any>) {
        this.scene = scene;
        this.gridStateProvider = getGridState;

        this.setupVehicle();
    }

    private async setupVehicle() {
        await this.initVehicle();

        this.calculateNewRoute();
        this.isReady = true;
    }

    private async initVehicle() {
        try {
            const carModel = await AssetLoader.loadModel('/public/assets/car.glb');
            carModel.position.set(this.startPosition.x, 0, this.startPosition.z);

            this.scene.add(carModel);
            this.vehicleMesh = carModel;
        } catch (error) {
            console.warn("Gagal memuat model 3D mobil, menggunakan placeholder kubus:", error);

            const geometry = new THREE.BoxGeometry(0.5, 0.3, 0.5);
            const material = new THREE.MeshStandardMaterial({ color: 0xffaa00 });
            const fallbackMesh = new THREE.Mesh(geometry, material);
            fallbackMesh.position.set(this.startPosition.x, 0.15, this.startPosition.z);

            this.scene.add(fallbackMesh);
            this.vehicleMesh = fallbackMesh;
        }
    }

    public calculateNewRoute() {
        if (!this.vehicleMesh) return;

        const blockedTiles = this.gridStateProvider();

        const path = Pathfinding.findPath(
            Math.round(this.vehicleMesh.position.x),
            Math.round(this.vehicleMesh.position.z),
            this.deliveryTarget.x,
            this.deliveryTarget.z,
            blockedTiles
        );

        if (path && path.length > 0) {
            this.currentPath = path;
            this.currentWaypointIndex = 0;
        } else {
            console.warn("Kurir terjebak! Tidak ada jalur aman yang ditemukan.");
        }
    }

    public update() {
        if (!this.isReady || !this.vehicleMesh) return;

        if (this.currentPath.length === 0 || this.currentWaypointIndex >= this.currentPath.length) {
            if (this.currentPath.length > 0) {
                const temp = this.startPosition;
                this.startPosition = this.deliveryTarget;
                this.deliveryTarget = temp;
                this.calculateNewRoute();
            }
            return;
        }

        const targetWaypoint = this.currentPath[this.currentWaypointIndex];

        const targetY = (this.vehicleMesh instanceof THREE.Mesh) ? 0.15 : 0;
        const targetPos = new THREE.Vector3(targetWaypoint.x, targetY, targetWaypoint.z);

        const distance = this.vehicleMesh.position.distanceTo(targetPos);

        if (distance > 0.05) {
            const direction = new THREE.Vector3().subVectors(targetPos, this.vehicleMesh.position).normalize();
            this.vehicleMesh.position.add(direction.multiplyScalar(this.speed));
            const angle = Math.atan2(-direction.z, direction.x);
            this.vehicleMesh.rotation.y = angle + Math.PI / 2;
        } else {
            this.currentWaypointIndex++;
        }
    }
}