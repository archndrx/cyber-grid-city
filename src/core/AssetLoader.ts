import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';

export class AssetLoader {
    private static loader = new GLTFLoader();
    private static cache: Map<string, THREE.Group> = new Map();

    public static async loadModel(url: string): Promise<THREE.Group> {
        if (this.cache.has(url)) {
            return this.cache.get(url)!.clone();
        }

        return new Promise((resolve, reject) => {
            this.loader.load(
                url,
                (gltf) => {
                    const model = gltf.scene;

                    const box = new THREE.Box3().setFromObject(model);
                    const size = box.getSize(new THREE.Vector3());
                    const maxDim = Math.max(size.x, size.y, size.z);

                    const scaleFactor = 0.95 / maxDim;
                    model.scale.set(scaleFactor, scaleFactor, scaleFactor);

                    const center = box.getCenter(new THREE.Vector3());
                    model.position.x = -center.x * scaleFactor;
                    model.position.y = -box.min.y * scaleFactor;
                    model.position.z = -center.z * scaleFactor;

                    const wrapper = new THREE.Group();
                    wrapper.add(model);

                    const textureLoader = new THREE.TextureLoader();
                    const fallbackTexture = textureLoader.load('/assets/Textures/colormap.png');
                    fallbackTexture.flipY = false;

                    wrapper.traverse((child) => {
                        if ((child as THREE.Mesh).isMesh) {
                            const mesh = child as THREE.Mesh;

                            mesh.castShadow = true;
                            mesh.receiveShadow = true;

                            if (mesh.material) {
                                const mat = mesh.material as THREE.MeshStandardMaterial;

                                if (!mat.map) {
                                    mat.map = fallbackTexture;
                                }

                                mat.roughness = 0.6;
                                mat.metalness = 0.1;
                                mat.needsUpdate = true;
                            }
                        }
                    });

                    this.cache.set(url, wrapper);
                    resolve(wrapper.clone());
                },
                undefined,
                (error) => reject(error)
            );
        });
    }
}