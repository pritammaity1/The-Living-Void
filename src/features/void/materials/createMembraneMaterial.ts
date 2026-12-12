import * as THREE from "three";

import { MATERIAL_CONFIG } from "../config/materialConfig";
import { VOID_SHADERS } from "../shaders";

export function createMembraneMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VOID_SHADERS.membrane.vertex,
    fragmentShader: VOID_SHADERS.membrane.fragment,
    uniforms: {
      uTime: { value: 0 },
      uBreath: { value: 1 },
      uTension: { value: 0.35 },
      uEnergy: { value: 0.45 },
      uDisturbance: { value: 0 },
      uQualityLevel: { value: 0.65 },
      uTransitionWave: { value: 0 },
      uLayerFocus: { value: 1 },
      uChargeLevel: { value: 0 },
      uScanY: { value: 0 },
      uScanStrength: { value: 0 },
      uEnvMap: { value: null },
      uHasEnvMap: { value: 0 },
      uModeWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
      uBaseOpacity: { value: MATERIAL_CONFIG.membrane.baseOpacity },
      uFresnelPower: { value: MATERIAL_CONFIG.membrane.fresnelPower },
      uPointerWorld: { value: new THREE.Vector3(0, 0, 0) },
      uPointerActive: { value: 0 },
      uShockwaveOrigin: { value: new THREE.Vector3(0, 0, 0) },
      uShockwaveProgress: { value: 0 },
      uShockwaveStrength: { value: 0 },
      uBaseColor: { value: new THREE.Color(MATERIAL_CONFIG.membrane.baseColor) },
      uRimColor: { value: new THREE.Color(MATERIAL_CONFIG.membrane.rimColor) },
      uCyanHighlight: {
        value: new THREE.Color(MATERIAL_CONFIG.membrane.cyanHighlight),
      },
      uIceRim: { value: new THREE.Color(MATERIAL_CONFIG.membrane.iceRim) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
  });
}
