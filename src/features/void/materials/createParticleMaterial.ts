import * as THREE from "three";

import { MATERIAL_CONFIG } from "../config/materialConfig";
import { VOID_SHADERS } from "../shaders";

export function createParticleMaterial(options?: {
  baseSize?: number;
  opacity?: number;
  pixelRatio?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VOID_SHADERS.particles.vertex,
    fragmentShader: VOID_SHADERS.particles.fragment,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: options?.pixelRatio ?? 1.5 },
      uBaseSize: { value: options?.baseSize ?? 1.2 },
      uOpacity: { value: options?.opacity ?? 0.68 },
      uUseGpuTexture: { value: 0 },
      uPositionTexture: { value: null },
      uEnergyGain: { value: 0.55 },
      uSwirlStrength: { value: 0.35 },
      uPointerWorld: { value: new THREE.Vector3(0, 0, 0) },
      uPointerActive: { value: 0 },
      uCoreColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
      uMembraneColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.lavender) },
      uOrbitColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
      uInteractionColor: {
        value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan),
      },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
