import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "../organism/Nucleus";
import { SHADER_CHUNKS } from "../shaders";

export interface VoidTerrainFloorProps {
  reducedMotion?: boolean;
  qualityLevel?: number;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

const TERRAIN_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uMirrorFlatness;

  varying vec2 vUv;
  varying float vElevation;
  varying float vRidge;
  varying vec3 vWorldPos;

  ${SHADER_CHUNKS.noise}
  ${SHADER_CHUNKS.fbm}

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle diagonal nebula waves inspired by scenes 01, 02, and 06
    float waveA = snoise3(vec3(pos.x * 0.28 + uTime * 0.04, pos.y * 0.24 - uTime * 0.03, 0.35));
    float waveB = fbm3(vec3(pos.x * 0.55 - 0.15, pos.y * 0.45 + uTime * 0.025, 1.2));

    float elevation = (waveA * 0.55 + waveB * 0.42) * uWaveAmp * (1.0 - uMirrorFlatness * 0.72);
    // Keep foreground/sides softly banked upward in Discovery while center stays lower
    float edgeLift = smoothstep(1.2, 6.5, abs(pos.x)) * uWaveAmp * 0.45 * (1.0 - uMirrorFlatness);
    pos.z += elevation + edgeLift;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    vElevation = elevation + edgeLift;
    vRidge = clamp(abs(waveA) * 0.7 + abs(waveB) * 0.5, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const TERRAIN_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uEnergy;
  uniform float uHorizonGlow;
  uniform float uWaveIntensity;
  uniform float uMirrorFlatness;
  uniform vec3 uVoidColor;
  uniform vec3 uVioletColor;
  uniform vec3 uCyanColor;

  varying vec2 vUv;
  varying float vElevation;
  varying float vRidge;
  varying vec3 vWorldPos;

  void main() {
    float distCenter = length(vWorldPos.xz);
    float edgeFade = 1.0 - smoothstep(4.0, 10.5, distCenter);
    float crest = pow(clamp(vRidge, 0.0001, 1.0), 2.4);

    // Subtle specular reflection basin directly beneath organism in Scene 06 Stillness
    float centerGlow = exp(-distCenter * distCenter * 0.16) * uMirrorFlatness;
    float ripple = 0.5 + 0.5 * sin(distCenter * 3.8 - uTime * 1.1);
    float mirrorHighlight = centerGlow * (0.35 + 0.65 * ripple);

    // Diagonal luminescent crest lines for Discovery terrain waves
    float waveVein = smoothstep(0.45, 0.92, vRidge) * uWaveIntensity;
    float horizonLine = smoothstep(0.18, 0.75, vUv.y) * (1.0 - smoothstep(0.75, 0.98, vUv.y));

    vec3 color = uVoidColor;
    color += uVioletColor * (crest * (0.22 + 0.42 * uWaveIntensity) + horizonLine * 0.16 * uHorizonGlow);
    color += uCyanColor * (waveVein * 0.28 + mirrorHighlight * 0.42);
    color += uVioletColor * centerGlow * 0.36;

    float alpha = clamp(
      (0.12 + crest * 0.45 * (uHorizonGlow + uWaveIntensity) + mirrorHighlight * 0.55) * edgeFade,
      0.0,
      0.86
    );

    gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.0)), alpha);
  }
`;

/**
 * Scroll-morphing Void horizon floor:
 * calm mist horizon (01) -> rising nebula ridges (02) -> reflective basin (06).
 */
export function VoidTerrainFloor({
  reducedMotion = false,
  moodStateRef,
}: VoidTerrainFloorProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(22, 16, 84, 56), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: TERRAIN_VERTEX_SHADER,
        fragmentShader: TERRAIN_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uWaveAmp: { value: 0.25 },
          uEnergy: { value: 0.34 },
          uHorizonGlow: { value: 0.7 },
          uWaveIntensity: { value: 0.15 },
          uMirrorFlatness: { value: 0.0 },
          uVoidColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.void) },
          uVioletColor: {
            value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet),
          },
          uCyanColor: {
            value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan),
          },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    const activeMaterial = meshRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (!activeMaterial) {
      return;
    }

    const mood = moodStateRef?.current;
    const w = mood?.sceneWeights ?? [1, 0, 0, 0, 0, 0];
    const bands = mood?.transitionBands ?? [0, 0, 0, 0, 0];
    const waveIntensity =
      w[1] * 0.95 + w[3] * 0.55 + w[4] * 0.45 + bands[0] * 0.52;
    const horizonGlow =
      w[0] * 0.85 + w[1] * 0.65 + w[5] * 0.72 + bands[4] * 0.45;
    const mirrorFlatness = Math.min(1, w[5] + bands[4] * 0.68);

    const u = activeMaterial.uniforms;
    u.uTime.value = reducedMotion ? 0 : (mood?.effectiveTime ?? clock.getElapsedTime());
    u.uEnergy.value = mood ? mood.energyLevel : 0.34;
    u.uWaveAmp.value = 0.2 + w[1] * 0.62 + w[3] * 0.25;
    u.uWaveIntensity.value = waveIntensity;
    u.uHorizonGlow.value = horizonGlow;
    u.uMirrorFlatness.value = mirrorFlatness;
  });

  return (
    <mesh
      ref={meshRef}
      name="void-terrain-floor"
      position={[0, -1.62, -1.25]}
      rotation={[-Math.PI / 2 + 0.09, 0, 0]}
      geometry={geometry}
      material={material}
      renderOrder={-4}
    />
  );
}
