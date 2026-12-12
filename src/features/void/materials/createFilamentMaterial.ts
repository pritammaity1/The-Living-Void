import * as THREE from "three";

import { MATERIAL_CONFIG } from "../config/materialConfig";
import { VOID_SHADERS } from "../shaders";

export function createFilamentMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VOID_SHADERS.filaments.vertex,
    fragmentShader: VOID_SHADERS.filaments.fragment,
    uniforms: {
      uTime: { value: 0 },
      uActivity: { value: 0.5 },
      uDisturbance: { value: 0 },
      uQualityLevel: { value: 0.65 },
      uTransitionWave: { value: 0 },
      uLayerFocus: { value: 1 },
      uBaseOpacity: { value: MATERIAL_CONFIG.filaments.baseOpacity },
      uPrimaryColor: {
        value: new THREE.Color(MATERIAL_CONFIG.filaments.primaryColor),
      },
      uSecondaryColor: {
        value: new THREE.Color(MATERIAL_CONFIG.filaments.secondaryColor),
      },
      uHighlightColor: {
        value: new THREE.Color(MATERIAL_CONFIG.filaments.highlightColor),
      },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
