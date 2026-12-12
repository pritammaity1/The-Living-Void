import * as THREE from "three";

import { MATERIAL_CONFIG } from "../config/materialConfig";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { VOID_SHADERS } from "../shaders";

export function createNucleusMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VOID_SHADERS.nucleus.vertex,
    fragmentShader: VOID_SHADERS.nucleus.fragment,
    uniforms: {
      uTime: { value: 0 },
      uBreath: { value: 1 },
      uEnergy: { value: 0.45 },
      uDisturbance: { value: 0 },
      uQualityLevel: { value: 0.65 },
      uTransitionWave: { value: 0 },
      uLayerFocus: { value: 1 },
      uChargeLevel: { value: 0 },
      uAudioBass: { value: 0 },
      uSpikeIntensity: { value: 1 },
      uScanY: { value: 0 },
      uScanStrength: { value: 0 },
      uAwakeningSurge: { value: 0 },
      uEnvMap: { value: null },
      uHasEnvMap: { value: 0 },
      uModeWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
      uPointerWorld: { value: new THREE.Vector3(0, 0, 0) },
      uPointerActive: { value: 0 },
      uShockwaveOrigin: { value: new THREE.Vector3(0, 0, 0) },
      uShockwaveProgress: { value: 0 },
      uShockwaveStrength: { value: 0 },
      uBaseColor: { value: new THREE.Color(MATERIAL_CONFIG.nucleus.baseColor) },
      uEmissiveColor: {
        value: new THREE.Color(MATERIAL_CONFIG.nucleus.emissiveColor),
      },
      uHighlightColor: {
        value: new THREE.Color(MATERIAL_CONFIG.nucleus.highlightColor),
      },
      uCyanAccent: {
        value: new THREE.Color(MATERIAL_CONFIG.nucleus.cyanAccent),
      },
      uRecessCenter: {
        value: new THREE.Vector3(...DEFAULT_ORGANISM_ANATOMY.recess.center),
      },
    },
    transparent: false,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}
