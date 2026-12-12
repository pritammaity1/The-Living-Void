import * as THREE from "three";

export function disposeTexture(
  texture: THREE.Texture | null | undefined,
): void {
  if (texture && typeof texture.dispose === "function") {
    texture.dispose();
  }
}

export function disposeRenderTarget(
  target: THREE.WebGLRenderTarget | null | undefined,
): void {
  if (target && typeof target.dispose === "function") {
    target.dispose();
  }
}

export function disposeMaterial(
  material: THREE.Material | THREE.Material[] | null | undefined,
): void {
  if (!material) {
    return;
  }

  const materials = Array.isArray(material) ? material : [material];

  for (const item of materials) {
    if (item instanceof THREE.ShaderMaterial) {
      for (const uniform of Object.values(item.uniforms)) {
        if (uniform?.value instanceof THREE.Texture) {
          disposeTexture(uniform.value);
        }
      }
    }

    for (const value of Object.values(item)) {
      if (value instanceof THREE.Texture) {
        disposeTexture(value);
      }
    }

    item.dispose();
  }
}

export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) {
    return;
  }

  root.traverse((child) => {
    const meshLike = child as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    if (meshLike.geometry && typeof meshLike.geometry.dispose === "function") {
      meshLike.geometry.dispose();
    }

    if (meshLike.material) {
      disposeMaterial(meshLike.material);
    }
  });
}
