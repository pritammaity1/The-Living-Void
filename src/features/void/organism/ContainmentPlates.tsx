import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import type { InteractionFrameState } from "../../interaction/InteractionController";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface ContainmentPlatesProps {
  reducedMotion?: boolean;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
  pmremEnvRef?: RefObject<THREE.Texture | null>;
}

const PLATE_SPECS = [
  { radius: 1.16, rot: [0.32, 0.15, 0.25], baseAngle: 0.0, speed: 0.14 },
  { radius: 1.19, rot: [0.32, 0.15, 0.25], baseAngle: Math.PI, speed: 0.14 },
  { radius: 1.24, rot: [-0.62, 0.88, -0.35], baseAngle: 0.65, speed: -0.18 },
  { radius: 1.27, rot: [-0.62, 0.88, -0.35], baseAngle: Math.PI + 0.65, speed: -0.18 },
  { radius: 1.33, rot: [0.85, -0.45, 0.72], baseAngle: 1.35, speed: 0.11 },
  { radius: 1.36, rot: [0.85, -0.45, 0.72], baseAngle: Math.PI + 1.35, speed: 0.11 },
] as const;

/**
 * Six slender articulated obsidian-titanium containment arcs cradling the ferrofluid nucleus.
 * Seal tightly in calm scenes, hinge open during 03/Core & MRI scan, and compress under Hold-Charge.
 */
export function ContainmentPlates({
  reducedMotion = false,
  interactionStateRef,
  moodStateRef,
  pmremEnvRef,
}: ContainmentPlatesProps) {
  const groupRef = useRef<THREE.Group>(null);

  const geometries = useMemo(
    () =>
      PLATE_SPECS.map((spec) => {
        const geo = new THREE.TorusGeometry(spec.radius, 0.011, 14, 72, Math.PI * 0.42);
        return geo;
      }),
    [],
  );

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#090814",
        emissive: MATERIAL_CONFIG.palette.energyViolet,
        emissiveIntensity: 0.18,
        roughness: 0.12,
        metalness: 0.94,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 2.35,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      for (const geo of geometries) {
        geo.dispose();
      }
      disposeMaterial(material);
    };
  }, [geometries, material]);

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) {
      return;
    }

    const mood = moodStateRef?.current;
    const live = interactionStateRef?.current;
    const t = reducedMotion ? 0 : (mood?.effectiveTime ?? clock.getElapsedTime());

    const coreOpen = mood?.sceneWeights[2] ?? 0;
    const disturbWeight = mood?.sceneWeights[3] ?? 0;
    const stillnessWeight = mood?.sceneWeights[5] ?? 0;
    const spiralWeight = mood?.modeWeights[3] ?? 0;
    const fractureWeight = mood?.modeWeights[2] ?? 0;
    const charge = live?.chargeLevel ?? 0;
    const shock = live ? (1 - live.shockwaveProgress) * live.shockwaveStrength : 0;
    const scanGlow = mood?.scanBeamStrength ?? 0;
    const speedDamp = 1 - stillnessWeight * 0.72;

    // Plates compress inward during hold-charge, hinge open in Core, and blast outward on Nova release
    const radialFactor =
      1 +
      coreOpen * 0.24 +
      fractureWeight * 0.22 +
      shock * 0.22 -
      charge * 0.18 +
      (mood?.sceneWeights[0] ?? 0) * -0.04;

    const jitterAmp = (charge * 0.032 + disturbWeight * 0.012) * (reducedMotion ? 0 : 1);

    for (let i = 0; i < group.children.length; i += 1) {
      const child = group.children[i] as THREE.Mesh;
      const spec = PLATE_SPECS[i];
      if (!spec) {
        continue;
      }

      const angleOffset =
        t * (spec.speed * speedDamp + spiralWeight * 0.42) + spec.baseAngle;
      child.rotation.set(
        spec.rot[0] + coreOpen * 0.34 * (i % 2 === 0 ? 1 : -1),
        spec.rot[1] + angleOffset,
        spec.rot[2] + fractureWeight * 0.28 * Math.sin(i * 1.7),
      );

      const jitter =
        jitterAmp > 0 ? Math.sin(t * 42 + i * 2.1) * jitterAmp : 0;
      child.scale.setScalar(radialFactor + jitter);

      const meshMat = child.material as THREE.MeshPhysicalMaterial | undefined;
      if (meshMat && i === 0) {
        const nextEnv = pmremEnvRef?.current ?? null;
        if (meshMat.envMap !== nextEnv) {
          meshMat.envMap = nextEnv;
          meshMat.needsUpdate = true;
        }
        meshMat.emissiveIntensity =
          0.2 + charge * 0.85 + coreOpen * 0.22 + scanGlow * 0.6;
        meshMat.emissive.setRGB(
          0.47 * (1 - charge * 0.5) + 0.26 * (charge + scanGlow * 0.5),
          0.39 * (1 - charge * 0.2) + 0.79 * (charge * 0.7 + scanGlow * 0.4),
          0.81 + 0.12 * charge,
        );
      }
    }
  });

  return (
    <group ref={groupRef} name="void-containment-plates">
      {PLATE_SPECS.map((_, idx) => (
        <mesh
          key={idx}
          geometry={geometries[idx]}
          material={material}
          renderOrder={2}
        />
      ))}
    </group>
  );
}
