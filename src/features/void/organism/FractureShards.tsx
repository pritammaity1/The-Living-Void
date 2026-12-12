import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { createSeededRandom, randomRange } from "../../../utils/math/seededRandom";
import type { InteractionFrameState } from "../../interaction/InteractionController";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface FractureShardsProps {
  count?: number;
  reducedMotion?: boolean;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

interface ShardSpec {
  dir: THREE.Vector3;
  baseRadius: number;
  scale: [number, number, number];
  rotSpeed: [number, number, number];
  phase: number;
}

/**
 * Faceted obsidian fracture shards orbiting and ejecting outward during Disturbance (04) & Fracture mode.
 */
export function FractureShards({
  count = 44,
  reducedMotion = false,
  interactionStateRef,
  moodStateRef,
}: FractureShardsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef(new THREE.Object3D());

  const geometry = useMemo(() => new THREE.OctahedronGeometry(0.056, 0), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#090813",
        emissive: MATERIAL_CONFIG.palette.energyViolet,
        emissiveIntensity: 0.38,
        roughness: 0.22,
        metalness: 0.84,
      }),
    [],
  );

  const specs = useMemo<ShardSpec[]>(() => {
    const rng = createSeededRandom(8404);
    const list: ShardSpec[] = [];

    for (let i = 0; i < count; i += 1) {
      const theta = randomRange(rng, 0, Math.PI * 2);
      const phi = Math.acos(randomRange(rng, -0.78, 0.78));
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi) * 0.85,
        Math.sin(phi) * Math.sin(theta),
      ).normalize();

      list.push({
        dir,
        baseRadius: randomRange(rng, 1.38, 2.35),
        scale: [
          randomRange(rng, 0.28, 0.62),
          randomRange(rng, 1.05, 2.05),
          randomRange(rng, 0.22, 0.48),
        ],
        rotSpeed: [
          randomRange(rng, -0.9, 0.9),
          randomRange(rng, -1.1, 1.1),
          randomRange(rng, -0.8, 0.8),
        ],
        phase: randomRange(rng, 0, Math.PI * 2),
      });
    }

    return list;
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }

    const mood = moodStateRef?.current;
    const live = interactionStateRef?.current;
    const disturbanceWeight = mood?.sceneWeights[3] ?? 0;
    const coreToDisturbBand = mood?.transitionBands[2] ?? 0;
    const disturbToConvBand = mood?.transitionBands[3] ?? 0;
    const fractureWeight = mood?.modeWeights[2] ?? 0;
    const shockBoost = live ? live.shockwaveStrength * (1 - live.shockwaveProgress) : 0;

    const activity = Math.min(
      1.2,
      disturbanceWeight * 0.95 +
        coreToDisturbBand * 0.65 +
        disturbToConvBand * 0.72 +
        fractureWeight * 1.05 +
        shockBoost * 0.65,
    );

    if (activity < 0.015) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const spiralPull = (mood?.modeWeights[3] ?? 0) + disturbToConvBand * 1.35;
    const activeMat = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (activeMat) {
      activeMat.emissiveIntensity = 0.28 + activity * 0.48;
    }

    const dummy = dummyRef.current;
    for (let i = 0; i < specs.length; i += 1) {
      const s = specs[i];
      const radialOffset =
        (s.baseRadius +
          Math.sin(t * 1.1 + s.phase) * 0.14 +
          fractureWeight * 0.42 +
          shockBoost * 0.52) *
        (1 - disturbToConvBand * 0.24);

      const orbitAngle = t * (0.22 + spiralPull * 0.9) + s.phase * 0.35;
      const cosA = Math.cos(orbitAngle);
      const sinA = Math.sin(orbitAngle);

      const x = s.dir.x * radialOffset;
      const y = s.dir.y * radialOffset;
      const z = s.dir.z * radialOffset;

      dummy.position.set(
        x * cosA - z * sinA,
        y + Math.cos(t * 0.8 + s.phase) * 0.08,
        x * sinA + z * cosA,
      );
      dummy.rotation.set(
        t * s.rotSpeed[0] + s.phase,
        t * s.rotSpeed[1],
        t * s.rotSpeed[2],
      );
      const scaleFactor = Math.min(1.15, activity);
      dummy.scale.set(
        s.scale[0] * scaleFactor,
        s.scale[1] * scaleFactor,
        s.scale[2] * scaleFactor,
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="void-fracture-shards"
      args={[geometry, material, count]}
      frustumCulled={false}
      renderOrder={3}
    />
  );
}
