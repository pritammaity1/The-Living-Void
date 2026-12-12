import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface CoreSingularityProps {
  reducedMotion?: boolean;
  energyLevel?: number;
  disturbanceLevel?: number;
  qualityLevel?: number;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

const SINGULARITY_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SINGULARITY_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uEnergy;
  uniform float uDisturbance;
  uniform float uLayerFocus;
  uniform vec4 uModeWeights;
  uniform vec3 uCyanColor;
  uniform vec3 uVioletColor;
  uniform vec3 uIceColor;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) {
      discard;
    }

    float angle = abs(p.x) + abs(p.y) > 0.0001 ? atan(p.y, p.x) : 0.0;
    float pulse = 0.88 + 0.12 * sin(uTime * 2.2);

    // Pinpoint optical core + tight 6-ray neural diffraction star (prevents hazy white fog)
    float coreHot = exp(-r * r * 92.0) * (0.95 + 0.55 * uEnergy);
    float innerGlow = exp(-r * r * 24.0) * (0.42 + 0.38 * uEnergy);
    float outerAura = exp(-r * r * 14.0) * (0.14 + 0.16 * uEnergy);

    float rayPhase = sin(angle * 3.0 + uTime * 0.45);
    float spikes = pow(clamp(abs(rayPhase), 0.0001, 1.0), 12.0) * exp(-r * 5.2) * (0.28 + 0.28 * uModeWeights.y + 0.2 * uDisturbance);

    vec3 color = uVioletColor * outerAura;
    color += uCyanColor * (innerGlow + spikes);
    color += uIceColor * coreHot;

    float alpha = clamp(
      (coreHot * 0.9 + innerGlow * 0.52 + outerAura * 0.3 + spikes * 0.45) * pulse * clamp(uLayerFocus, 0.3, 1.35),
      0.0,
      0.95
    );

    gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.5)), alpha);
  }
`;

/**
 * Luminous cyan-white optical singularity nestled inside the nucleus central recess.
 */
export function CoreSingularity({
  reducedMotion = false,
  energyLevel = 0.45,
  disturbanceLevel = 0,
  moodStateRef,
}: CoreSingularityProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(0.56, 0.56), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SINGULARITY_VERTEX_SHADER,
        fragmentShader: SINGULARITY_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: energyLevel },
          uDisturbance: { value: disturbanceLevel },
          uLayerFocus: { value: 1 },
          uModeWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
          uCyanColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
          uVioletColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uIceColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.ice) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  useFrame(({ clock, camera }) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }

    mesh.quaternion.copy(camera.quaternion);
    const activeMaterial = mesh.material as THREE.ShaderMaterial | undefined;
    if (!activeMaterial) {
      return;
    }

    const mood = moodStateRef?.current;
    const u = activeMaterial.uniforms;
    u.uTime.value = reducedMotion
      ? 0
      : mood
        ? mood.effectiveTime
        : clock.getElapsedTime();
    u.uEnergy.value = mood
      ? mood.energyLevel + mood.audioBass * 0.65 + mood.chargeLevel * 0.55 + mood.awakeningSurge * 0.8
      : energyLevel;
    u.uDisturbance.value = mood ? mood.disturbanceLevel : disturbanceLevel;
    u.uLayerFocus.value = mood
      ? Math.max(mood.nucleusFocus, mood.filamentFocus)
      : 1;
    if (mood) {
      (u.uModeWeights.value as THREE.Vector4).set(
        mood.modeWeights[0],
        mood.modeWeights[1],
        mood.modeWeights[2],
        mood.modeWeights[3],
      );
    }
  });

  const recess = DEFAULT_ORGANISM_ANATOMY.recess.center;

  return (
    <mesh
      ref={meshRef}
      name="void-organism-singularity"
      position={[recess[0], recess[1], 0.14]}
      geometry={geometry}
      material={material}
      renderOrder={2}
    />
  );
}
