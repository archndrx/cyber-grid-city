import * as THREE from 'three';
import { Pathfinding } from './Pathfinding';
import { AssetLoader } from '../core/AssetLoader';

interface VehicleData {
    mesh: THREE.Object3D;
    currentPath: { x: number; z: number }[];
    currentWaypointIndex: number;
    startPosition: { x: number; z: number };
    deliveryTarget: { x: number; z: number };
    speed: number;
    isReady: boolean;
}

export class VehicleSystem {
    private scene: THREE.Scene;
    private gridStateProvider: () => Map<string, any>;

    private vehicles: VehicleData[] = [];

    constructor(scene: THREE.Scene, getGridState: () => Map<string, any>) {
        this.scene = scene;
        this.gridStateProvider = getGridState;

        this.spawnVehicle({ x: -5, z: -5 }, { x: 5, z: 5 });
    }

    public async spawnVehicle(start: { x: number; z: number }, target: { x: number; z: number }) {
        const randomSpeed = 0.06 + Math.random() * 0.04;

        const vehicleData: VehicleData = {
            mesh: null!,
            currentPath: [],
            currentWaypointIndex: 0,
            startPosition: { ...start },
            deliveryTarget: { ...target },
            speed: randomSpeed,
            isReady: false
        };

        try {
            const carModel = await AssetLoader.loadModel('/assets/car.glb');
            carModel.position.set(start.x, 0, start.z);

            this.scene.add(carModel);
            vehicleData.mesh = carModel;
            vehicleData.isReady = true;

            this.calculateRouteForVehicle(vehicleData);

            this.vehicles.push(vehicleData);

            this.updateCourierHUD();

        } catch (error) {
            console.warn("Gagal load model mobil, memunculkan fallback kubus...");
            const geometry = new THREE.BoxGeometry(0.5, 0.3, 0.5);
            const material = new THREE.MeshStandardMaterial({ color: 0xffaa00 });
            const fallbackMesh = new THREE.Mesh(geometry, material);
            fallbackMesh.position.set(start.x, 0.15, start.z);

            this.scene.add(fallbackMesh);
            vehicleData.mesh = fallbackMesh;
            vehicleData.isReady = true;

            this.calculateRouteForVehicle(vehicleData);
            this.vehicles.push(vehicleData);
            this.updateCourierHUD();
        }
    }

    private calculateRouteForVehicle(v: VehicleData) {
        if (!v.mesh) return;
        const blockedTiles = this.gridStateProvider();

        const path = Pathfinding.findPath(
            Math.round(v.mesh.position.x),
            Math.round(v.mesh.position.z),
            v.deliveryTarget.x,
            v.deliveryTarget.z,
            blockedTiles
        );

        if (path && path.length > 0) {
            v.currentPath = path;
            v.currentWaypointIndex = 0;
        }
    }

    public calculateAllRoutes() {
        this.vehicles.forEach(v => this.calculateRouteForVehicle(v));
    }

    public update() {
        this.vehicles.forEach((v) => {
            if (!v.isReady || !v.mesh) return;

            if (v.currentPath.length === 0 || v.currentWaypointIndex >= v.currentPath.length) {
                if (v.currentPath.length > 0) {
                    const temp = v.startPosition;
                    v.startPosition = v.deliveryTarget;
                    v.deliveryTarget = temp;
                    this.calculateRouteForVehicle(v);
                }
                return;
            }

            const targetWaypoint = v.currentPath[v.currentWaypointIndex];
            const targetY = (v.mesh instanceof THREE.Mesh) ? 0.15 : 0;
            const targetPos = new THREE.Vector3(targetWaypoint.x, targetY, targetWaypoint.z);

            const distance = v.mesh.position.distanceTo(targetPos);

            if (distance > 0.05) {
                const direction = new THREE.Vector3().subVectors(targetPos, v.mesh.position).normalize();
                v.mesh.position.add(direction.multiplyScalar(v.speed));

                const angle = Math.atan2(-direction.z, direction.x);
                v.mesh.rotation.y = angle + Math.PI / 2; 
            } else {
                v.currentWaypointIndex++;
            }
        });
    }

    private updateCourierHUD() {
        const courierStatsElement = document.getElementById('stat-couriers');
        if (courierStatsElement) {
            courierStatsElement.innerText = this.vehicles.length.toString();
        }
    }
}