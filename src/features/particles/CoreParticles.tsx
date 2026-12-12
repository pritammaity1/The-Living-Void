import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../lib/three/resourceDisposal";
import { clamp } from "../../utils/math/interpolation";
import type { InteractionFrameState } from "../interaction/InteractionController";
import { PARTICLE_ALLOCATIONS } from "../void/config/particleConfig";
import { createParticleMaterial } from "../void/materials/createParticleMaterial";
import type { OrganismMoodSnapshot } from "../void/organism/Nucleus";
import {
  createCategoryParticleGeometry,
  type SharedParticleAttributes,
} from "./createParticleData";
import type {
  ParticleCategory,
  ParticleDataBundle,
  ParticleModeTarget,
} from "./particleTypes";

export interface ParticleFamilyLayerProps {
  category: ParticleCategory;
  bundle: ParticleDataBundle;
  sharedAttributes: SharedParticleAttributes;
  reducedMotion?: boolean;
  energyGain?: number;
  swirlStrength?: number;
  pixelRatio?: number;
  useGpuTexture?: boolean;
  positionTextureRef?: RefObject<THREE.Texture | null>;
  pointerWorld?: THREE.Vector3;
  pointerActive?: number;
  opacityScale?: number;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
  modeTargetRef?: RefObject<ParticleModeTarget | null>;
}

export function ParticleFamilyLayer({
  category,
  bundle,
  sharedAttributes,
  reducedMotion = false,
  energyGain = 0.55,
  swirlStrength = 0.35,
  pixelRatio = 1.5,
  useGpuTexture = false,
  positionTextureRef,
  pointerWorld,
  pointerActive = 0,
  opacityScale = 1,
  interactionStateRef,
  moodStateRef,
  modeTargetRef,
}: ParticleFamilyLayerProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const spec = PARTICLE_ALLOCATIONS[category];

  const geometry = useMemo(
    () => createCategoryParticleGeometry(sharedAttributes, bundle, category),
    [sharedAttributes, bundle, category],
  );
  const material = useMemo(
    () =>
      createParticleMaterial({
        baseSize: spec.baseSize,
        opacity: spec.opacity,
        pixelRatio,
      }),
    [spec.baseSize, spec.opacity, pixelRatio],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      disposeMaterial(material);
    };
  }, [material]);

  useFrame(({ clock }) => {
    const activeMaterial = pointsRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (!activeMaterial) {
      return;
    }

    const u = activeMaterial.uniforms;
    const mood = moodStateRef?.current;
    const liveMode = modeTargetRef?.current;
    const baseOpacity = mood ? mood.particleOpacity : opacityScale;
    const focusBoost = mood ? mood.particleFocus : 1;

    u.uTime.value = reducedMotion ? 0 : (mood?.effectiveTime ?? clock.getElapsedTime());
    u.uPixelRatio.value = pixelRatio;
    u.uOpacity.value = spec.opacity * clamp(baseOpacity * focusBoost, 0.08, 1.35);
    u.uEnergyGain.value = liveMode ? liveMode.energyGain : energyGain;
    u.uSwirlStrength.value = liveMode ? liveMode.swirlStrength : swirlStrength;
    const activeTexture = positionTextureRef?.current ?? null;
    u.uUseGpuTexture.value = useGpuTexture && activeTexture ? 1 : 0;
    u.uPositionTexture.value = activeTexture;
    const live = interactionStateRef?.current;
    u.uPointerActive.value = live ? live.pointerActive : pointerActive;

    const ptr = live?.pointerWorld ?? pointerWorld;
    if (ptr) {
      (u.uPointerWorld.value as THREE.Vector3).copy(ptr);
    }
  });

  return (
    <points
      ref={pointsRef}
      name={`void-particles-${category}`}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={4}
    />
  );
}
