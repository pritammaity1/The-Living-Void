import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { clampDeltaSeconds } from "../../../utils/animation/timing";
import { damp } from "../../../utils/math/interpolation";
import type { InteractionFrameState } from "../../interaction/InteractionController";
import { ContainmentPlates } from "./ContainmentPlates";
import { CoreSingularity } from "./CoreSingularity";
import { EnergyFilaments } from "./EnergyFilaments";
import { Membrane } from "./Membrane";
import { Nucleus, type OrganismMoodSnapshot } from "./Nucleus";

export interface VoidOrganismProps {
  resolutionScale?: number;
  reducedMotion?: boolean;
  energyLevel?: number;
  disturbanceLevel?: number;
  membraneTension?: number;
  filamentActivity?: number;
  qualityLevel?: number;
  pointerWorld?: THREE.Vector3;
  pointerActive?: number;
  shockwaveOrigin?: THREE.Vector3;
  shockwaveProgress?: number;
  shockwaveStrength?: number;
  targetScale?: number;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
  envTextureRef?: RefObject<THREE.Texture | null>;
  pmremEnvRef?: RefObject<THREE.Texture | null>;
}

/**
 * Persistent Asymmetrical Bio-Digital Nucleus rendered across all six scenes.
 */
export function VoidOrganism({
  resolutionScale = 1,
  reducedMotion = false,
  energyLevel = 0.45,
  disturbanceLevel = 0,
  membraneTension = 0.35,
  filamentActivity = 0.5,
  qualityLevel = 0.65,
  pointerWorld,
  pointerActive = 0,
  shockwaveOrigin,
  shockwaveProgress = 0,
  shockwaveStrength = 0,
  targetScale = 1,
  interactionStateRef,
  moodStateRef,
  envTextureRef,
  pmremEnvRef,
}: VoidOrganismProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, rawDelta) => {
    const group = groupRef.current;
    if (!group) {
      return;
    }

    const delta = clampDeltaSeconds(rawDelta);
    const liveMood = moodStateRef?.current;
    const goalScale = liveMood ? liveMood.targetScale : targetScale;
    const activeEnergy = liveMood ? liveMood.energyLevel : energyLevel;
    const activeDisturbance = liveMood
      ? liveMood.disturbanceLevel
      : disturbanceLevel;

    const nextScale = damp(group.scale.x, goalScale, 4.5, delta);
    group.scale.setScalar(nextScale);

    if (reducedMotion) {
      group.rotation.y = 0.14;
      group.rotation.x = 0.04;
      return;
    }

    const t = clock.getElapsedTime();
    const rotBoost = liveMood ? liveMood.rotationBoost : 0;
    group.rotation.y += delta * (0.08 + activeEnergy * 0.1 + rotBoost);
    group.rotation.x = Math.sin(t * 0.32) * 0.08 + activeDisturbance * 0.08;
    group.rotation.z = Math.cos(t * 0.24) * 0.04 + rotBoost * 0.06;
  });

  return (
    <group ref={groupRef} name="void-organism">
      <Nucleus
        resolutionScale={resolutionScale}
        reducedMotion={reducedMotion}
        energyLevel={energyLevel}
        disturbanceLevel={disturbanceLevel}
        qualityLevel={qualityLevel}
        pointerWorld={pointerWorld}
        pointerActive={pointerActive}
        shockwaveOrigin={shockwaveOrigin}
        shockwaveProgress={shockwaveProgress}
        shockwaveStrength={shockwaveStrength}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        envTextureRef={envTextureRef}
      />

      <CoreSingularity
        reducedMotion={reducedMotion}
        energyLevel={energyLevel}
        disturbanceLevel={disturbanceLevel}
        qualityLevel={qualityLevel}
        moodStateRef={moodStateRef}
      />

      <Membrane
        resolutionScale={resolutionScale}
        reducedMotion={reducedMotion}
        energyLevel={energyLevel}
        disturbanceLevel={disturbanceLevel}
        tension={membraneTension}
        qualityLevel={qualityLevel}
        pointerWorld={pointerWorld}
        pointerActive={pointerActive}
        shockwaveOrigin={shockwaveOrigin}
        shockwaveProgress={shockwaveProgress}
        shockwaveStrength={shockwaveStrength}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        envTextureRef={envTextureRef}
      />

      <ContainmentPlates
        reducedMotion={reducedMotion}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        pmremEnvRef={pmremEnvRef}
      />

      <EnergyFilaments
        resolutionScale={resolutionScale}
        reducedMotion={reducedMotion}
        activity={filamentActivity}
        disturbanceLevel={disturbanceLevel}
        qualityLevel={qualityLevel}
        moodStateRef={moodStateRef}
      />
    </group>
  );
}
