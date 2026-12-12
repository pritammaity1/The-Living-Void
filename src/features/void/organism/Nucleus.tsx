import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { useExperienceStore } from "../../../state/experienceStore";
import { getSharedGeometryWorkerClient } from "../../../workers/geometry.workers";
import type { InteractionFrameState } from "../../interaction/InteractionController";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { createNucleusGeometry } from "../geometry/createNucleusGeometry";
import { buildBufferGeometryFromData } from "../geometry/geometryUtils";
import { createNucleusMaterial } from "../materials/createNucleusMaterial";

export interface OrganismMoodSnapshot {
  energyLevel: number;
  disturbanceLevel: number;
  membraneTension: number;
  filamentActivity: number;
  particleOpacity: number;
  targetScale: number;
  transitionWave: number;
  rotationBoost: number;
  scrollProgress: number;
  sceneWeights: [number, number, number, number, number, number];
  transitionBands: [number, number, number, number, number];
  modeWeights: [number, number, number, number];
  nucleusFocus: number;
  membraneFocus: number;
  filamentFocus: number;
  particleFocus: number;
  chargeLevel: number;
  audioBass: number;
  scanBeamY: number;
  scanBeamStrength: number;
  spikeMultiplier: number;
  awakeningSurge: number;
  effectiveTime: number;
}

export interface OrganismLayerProps {
  resolutionScale?: number;
  reducedMotion?: boolean;
  energyLevel?: number;
  disturbanceLevel?: number;
  qualityLevel?: number;
  pointerWorld?: THREE.Vector3;
  pointerActive?: number;
  shockwaveOrigin?: THREE.Vector3;
  shockwaveProgress?: number;
  shockwaveStrength?: number;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
  envTextureRef?: RefObject<THREE.Texture | null>;
}

export function Nucleus({
  resolutionScale = 1,
  reducedMotion = false,
  energyLevel = 0.45,
  disturbanceLevel = 0,
  qualityLevel = 0.65,
  pointerWorld,
  pointerActive = 0,
  shockwaveOrigin,
  shockwaveProgress = 0,
  shockwaveStrength = 0,
  interactionStateRef,
  moodStateRef,
  envTextureRef,
}: OrganismLayerProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const markNucleusReady = useExperienceStore((state) => state.markNucleusReady);

  // Instant lightweight seed geometry so initial paint never stalls the main thread
  const [geometry, setGeometry] = useState<THREE.BufferGeometry>(() =>
    createNucleusGeometry(DEFAULT_ORGANISM_ANATOMY, Math.min(0.58, resolutionScale)),
  );
  const material = useMemo(() => createNucleusMaterial(), []);

  useEffect(() => {
    let cancelled = false;
    const workerClient = getSharedGeometryWorkerClient();

    void workerClient
      .requestGeometry("build-nucleus", DEFAULT_ORGANISM_ANATOMY, resolutionScale)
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
        markNucleusReady();
      })
      .catch(() => {
        if (!cancelled) {
          markNucleusReady();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resolutionScale, markNucleusReady]);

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
    uniforms.uEnergy.value = mood ? mood.energyLevel : energyLevel;
    uniforms.uDisturbance.value = mood ? mood.disturbanceLevel : disturbanceLevel;
    uniforms.uQualityLevel.value = qualityLevel;
    uniforms.uTransitionWave.value = mood ? mood.transitionWave : 0;
    uniforms.uLayerFocus.value = mood ? mood.nucleusFocus : 1;
    uniforms.uChargeLevel.value = live ? live.chargeLevel : 0;
    uniforms.uAudioBass.value = mood ? mood.audioBass : 0;
    uniforms.uSpikeIntensity.value = mood ? mood.spikeMultiplier : 1;
    uniforms.uScanY.value = mood ? mood.scanBeamY : 0;
    uniforms.uScanStrength.value = mood ? mood.scanBeamStrength : 0;
    uniforms.uAwakeningSurge.value = mood ? mood.awakeningSurge : 0;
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
      name="void-organism-nucleus"
      geometry={geometry}
      material={material}
      renderOrder={1}
    />
  );
}
