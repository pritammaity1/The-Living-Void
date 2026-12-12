import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { createSeededRandom, randomRange } from "../../../utils/math/seededRandom";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "../organism/Nucleus";

export interface ParallaxDustProps {
  count?: number;
  reducedMotion?: boolean;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

/**
 * Multi-depth foreground and mid-depth bioluminescent dust planes creating parallax separation.
 */
export function ParallaxDust({
  count = 140,
  reducedMotion = false,
  moodStateRef,
}: ParallaxDustProps) {
  const nearRef = useRef<THREE.Points>(null);
  const midRef = useRef<THREE.Points>(null);

  const layers = useMemo(() => {
    const rng = createSeededRandom(5519);
    const nearPos = new Float32Array(count * 3);
    const midPos = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      let nx = randomRange(rng, -4.2, 4.2);
      let ny = randomRange(rng, -2.5, 2.5);
      const radial = Math.hypot(nx, ny);
      if (radial < 1.35) {
        const push = 1.35 / Math.max(0.08, radial);
        nx *= push;
        ny *= push;
      }
      nearPos[i3] = nx;
      nearPos[i3 + 1] = ny;
      nearPos[i3 + 2] = randomRange(rng, 1.3, 2.9);

      midPos[i3] = randomRange(rng, -5.2, 5.2);
      midPos[i3 + 1] = randomRange(rng, -3.0, 3.0);
      midPos[i3 + 2] = randomRange(rng, -4.5, -1.2);
    }

    const nearGeo = new THREE.BufferGeometry();
    nearGeo.setAttribute("position", new THREE.BufferAttribute(nearPos, 3));
    const midGeo = new THREE.BufferGeometry();
    midGeo.setAttribute("position", new THREE.BufferAttribute(midPos, 3));

    return { nearGeo, midGeo };
  }, [count]);

  const materials = useMemo(() => {
    const nearMat = new THREE.PointsMaterial({
      color: MATERIAL_CONFIG.palette.signalCyan,
      size: 0.012,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const midMat = new THREE.PointsMaterial({
      color: MATERIAL_CONFIG.palette.lavender,
      size: 0.014,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { nearMat, midMat };
  }, []);

  useEffect(() => {
    return () => {
      layers.nearGeo.dispose();
      layers.midGeo.dispose();
      disposeMaterial(materials.nearMat);
      disposeMaterial(materials.midMat);
    };
  }, [layers, materials]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const mood = moodStateRef?.current;
    const scroll = mood?.scrollProgress ?? 0;

    if (nearRef.current) {
      nearRef.current.position.y = (scroll - 0.5) * 0.9;
      if (!reducedMotion) {
        nearRef.current.rotation.z += dt * 0.015;
      }
      const nearMat = nearRef.current.material as THREE.PointsMaterial | undefined;
      if (nearMat) {
        nearMat.opacity =
          0.12 +
          (mood?.sceneWeights[1] ?? 0) * 0.18 +
          (mood?.sceneWeights[3] ?? 0) * 0.14;
      }
    }

    if (midRef.current) {
      midRef.current.position.y = (scroll - 0.5) * -0.45;
      if (!reducedMotion) {
        const t = mood?.effectiveTime ?? clock.getElapsedTime();
        midRef.current.rotation.y = Math.sin(t * 0.12) * 0.08;
      }
    }
  });

  return (
    <group name="void-parallax-dust">
      <points
        ref={nearRef}
        geometry={layers.nearGeo}
        material={materials.nearMat}
        renderOrder={5}
      />
      <points
        ref={midRef}
        geometry={layers.midGeo}
        material={materials.midMat}
        renderOrder={-1}
      />
    </group>
  );
}
