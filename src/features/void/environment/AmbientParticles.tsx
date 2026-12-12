import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { createSeededRandom, randomRange } from "../../../utils/math/seededRandom";
import { MATERIAL_CONFIG } from "../config/materialConfig";

export interface AmbientParticlesProps {
  count?: number;
  reducedMotion?: boolean;
}

/**
 * Sparse distant void dust motes establishing scale without crowding the organism.
 */
export function AmbientParticles({
  count = 200,
  reducedMotion = false,
}: AmbientParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const rng = createSeededRandom(9001);
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const theta = randomRange(rng, 0, Math.PI * 2);
      const phi = Math.acos(randomRange(rng, -0.85, 0.85));
      const radius = randomRange(rng, 4.2, 9.8);
      const p3 = i * 3;
      positions[p3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[p3 + 1] = radius * Math.cos(phi) * 0.72;
      positions[p3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: MATERIAL_CONFIG.palette.lavender,
        size: 0.016,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (reducedMotion || !pointsRef.current) {
      return;
    }
    pointsRef.current.rotation.y += Math.min(delta, 0.05) * 0.018;
  });

  return (
    <points
      ref={pointsRef}
      name="void-ambient-particles"
      geometry={geometry}
      material={material}
      renderOrder={-2}
    />
  );
}
