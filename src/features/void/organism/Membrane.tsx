import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { getSharedGeometryWorkerClient } from "../../../workers/geometry.workers";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { createMembraneGeometry } from "../geometry/createMembraneGeometry";
import { buildBufferGeometryFromData } from "../geometry/geometryUtils";
import { createMembraneMaterial } from "../materials/createMembraneMaterial";
import type { OrganismLayerProps } from "./Nucleus";

export interface MembraneProps extends OrganismLayerProps {
  tension?: number;
}

export function Membrane({
  resolutionScale = 1,
  reducedMotion = false,
  energyLevel = 0.45,
  disturbanceLevel = 0,
  tension = 0.35,
  qualityLevel = 0.65,
  pointerWorld,
  pointerActive = 0,
  shockwaveOrigin,
  shockwaveProgress = 0,
  shockwaveStrength = 0,
  interactionStateRef,
  moodStateRef,
  envTextureRef,
}: MembraneProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const [geometry, setGeometry] = useState<THREE.BufferGeometry>(() =>
    createMembraneGeometry(DEFAULT_ORGANISM_ANATOMY, Math.min(0.58, resolutionScale)),
  );
  const material = useMemo(() => createMembraneMaterial(), []);

  useEffect(() => {
    let cancelled = false;
    const workerClient = getSharedGeometryWorkerClient();

    void workerClient
      .requestGeometry("build-membrane", DEFAULT_ORGANISM_ANATOMY, resolutionScale)
      .then((buffers) => {
        if (cancelled) {
          return;
        }
        const nextGeometry = buildBufferGeometryFromData(buffers);
        setGeometry((prev) => {
          if (prev !== nextGeometry) {
            prev.dispose();
          }
          return nextGeometry;
        });
      })
      .catch(() => {
        // Keep active seed geometry if worker request is superseded.
      });

    return () => {
      cancelled = true;
    };
  }, [resolutionScale]);

  const latestGeometryRef = useRef(geometry);

  useEffect(() => {
    latestGeometryRef.current = geometry;
  }, [geometry]);

  useEffect(() => {
    return () => {
      latestGeometryRef.current.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeMaterial(material);
    };
  }, [material]);

  useFrame(({ clock }) => {
    const activeMaterial = meshRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (!activeMaterial) {
      return;
    }

    const uniforms = activeMaterial.uniforms;
    const live = interactionStateRef?.current;
    const mood = moodStateRef?.current;
    uniforms.uTime.value = reducedMotion
      ? 0
      : mood
        ? mood.effectiveTime
        : clock.getElapsedTime();
    uniforms.uBreath.value = reducedMotion ? 0.15 : 1.0;
    uniforms.uTension.value = mood ? mood.membraneTension : tension;
    uniforms.uEnergy.value = mood ? mood.energyLevel : energyLevel;
    uniforms.uDisturbance.value = mood ? mood.disturbanceLevel : disturbanceLevel;
    uniforms.uQualityLevel.value = qualityLevel;
    uniforms.uTransitionWave.value = mood ? mood.transitionWave : 0;
    uniforms.uLayerFocus.value = mood ? mood.membraneFocus : 1;
    uniforms.uChargeLevel.value = live ? live.chargeLevel : 0;
    uniforms.uScanY.value = mood ? mood.scanBeamY : 0;
    uniforms.uScanStrength.value = mood ? mood.scanBeamStrength : 0;
    const envTex = envTextureRef?.current ?? null;
    uniforms.uEnvMap.value = envTex;
    uniforms.uHasEnvMap.value = envTex ? 1 : 0;
    if (mood) {
      (uniforms.uModeWeights.value as THREE.Vector4).set(
        mood.modeWeights[0],
        mood.modeWeights[1],
        mood.modeWeights[2],
        mood.modeWeights[3],
      );
    }
    uniforms.uPointerActive.value = live ? live.pointerActive : pointerActive;
    uniforms.uShockwaveProgress.value = live
      ? live.shockwaveProgress
      : shockwaveProgress;
    uniforms.uShockwaveStrength.value = live
      ? live.shockwaveStrength
      : shockwaveStrength;

    const ptr = live?.pointerWorld ?? pointerWorld;
    if (ptr) {
      (uniforms.uPointerWorld.value as THREE.Vector3).copy(ptr);
    }
    const shock = live?.shockwaveOrigin ?? shockwaveOrigin;
    if (shock) {
      (uniforms.uShockwaveOrigin.value as THREE.Vector3).copy(shock);
    }
  });

  return (
    <mesh
      ref={meshRef}
      name="void-organism-membrane"
      geometry={geometry}
      material={material}
      renderOrder={2}
    />
  );
}
