import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import { usePerformanceStore } from "../../state/performanceStore";
import type { ForceFieldWeights } from "../../types/interaction.types";
import type { GPUComputeSupport } from "../../types/rendering.types";
import { clampDeltaSeconds } from "../../utils/animation/timing";
import type { InteractionFrameState } from "../interaction/InteractionController";
import type { OrganismMoodSnapshot } from "../void/organism/Nucleus";
import { PARTICLE_SIMULATION_CONFIG } from "../void/config/particleConfig";
import { ParticleSimulation } from "../void/simulation/ParticleSimulation";
import { ParticleFamilyLayer } from "./CoreParticles";
import { InteractionParticles } from "./InteractionParticles";
import { MembraneParticles } from "./MembraneParticles";
import { OrbitParticles } from "./OrbitParticles";
import {
  createParticleData,
  createSharedParticleAttributes,
} from "./createParticleData";
import {
  getParticleModeTarget,
  interpolateParticleModeTarget,
} from "./particleModes";
import type { ParticleMode, ParticleModeTarget } from "./particleTypes";

export interface ParticleFieldProps {
  particleBudget?: number;
  mode?: ParticleMode;
  allowGpu?: boolean;
  gpuCompute?: GPUComputeSupport;
  reducedMotion?: boolean;
  pixelRatio?: number;
  pointerWorld?: THREE.Vector3;
  pointerVelocity?: THREE.Vector3;
  pointerActive?: number;
  forceWeights?: ForceFieldWeights;
  shockwaveOrigin?: THREE.Vector3;
  shockwaveProgress?: number;
  shockwaveStrength?: number;
  opacityScale?: number;
  turbulenceScale?: number;
  swirlScale?: number;
  frozen?: boolean;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

const DEFAULT_WEIGHTS: ForceFieldWeights = {
  attraction: 0.3,
  repulsion: 0.15,
  vortex: 0.35,
  wake: 0.25,
  distortion: 0.2,
};

/**
 * Coordinates the four-family particle ecosystem and GPU/CPU simulation step.
 */
export function ParticleField({
  particleBudget = PARTICLE_SIMULATION_CONFIG.totalCount,
  mode = "organic",
  allowGpu = true,
  gpuCompute = { supported: false, precision: "none" },
  reducedMotion = false,
  pixelRatio = 1.5,
  pointerWorld,
  pointerVelocity,
  pointerActive = 0,
  forceWeights = DEFAULT_WEIGHTS,
  shockwaveOrigin,
  shockwaveProgress = 0,
  shockwaveStrength = 0,
  opacityScale = 1,
  turbulenceScale = 1,
  swirlScale = 1,
  frozen = false,
  interactionStateRef,
  moodStateRef,
}: ParticleFieldProps) {
  const { gl } = useThree();
  const setSimulationBackend = usePerformanceStore(
    (state) => state.setSimulationBackend,
  );

  const bundle = useMemo(
    () => createParticleData(particleBudget, PARTICLE_SIMULATION_CONFIG.seed),
    [particleBudget],
  );
  const sharedAttributes = useMemo(
    () => createSharedParticleAttributes(bundle),
    [bundle],
  );

  const simulation = useMemo(
    () =>
      new ParticleSimulation({
        bundle,
        gpuCompute,
        allowGpu,
        reducedMotion,
      }),
    [bundle, gpuCompute, allowGpu, reducedMotion],
  );

  const groupRef = useRef<THREE.Group>(null);
  const currentModeRef = useRef<ParticleModeTarget>(getParticleModeTarget(mode));
  const textureRef = useRef<THREE.Texture | null>(null);

  useEffect(() => {
    setSimulationBackend(simulation.getActiveBackend());
    return () => {
      simulation.dispose();
    };
  }, [simulation, setSimulationBackend]);

  useFrame(({ clock }, rawDelta) => {
    if (frozen) {
      return;
    }

    const dt = clampDeltaSeconds(rawDelta);
    const baseMode = getParticleModeTarget(mode);
    const desiredMode: ParticleModeTarget = {
      ...baseMode,
      turbulence: baseMode.turbulence * turbulenceScale,
      swirlStrength: baseMode.swirlStrength * swirlScale,
    };
    currentModeRef.current = interpolateParticleModeTarget(
      currentModeRef.current,
      desiredMode,
      Math.min(1, dt * 4.5),
    );

    const live = interactionStateRef?.current;
    const activePointerWorld = live?.pointerWorld ?? pointerWorld;
    const activePointerVel = live?.pointerVelocity ?? pointerVelocity;
    const activePointerWeight = live ? live.pointerActive : pointerActive;
    const activeForceWeights = live ? live.forceParams.weights : forceWeights;
    const activeShockOrigin = live?.shockwaveOrigin ?? shockwaveOrigin;
    const activeShockProgress = live
      ? live.shockwaveProgress
      : shockwaveProgress;
    const activeShockStrength = live
      ? live.shockwaveStrength
      : shockwaveStrength;

    const mood = moodStateRef?.current;
    const output = simulation.step(gl, {
      time: mood ? mood.effectiveTime : clock.getElapsedTime(),
      deltaSeconds: dt,
      modeTarget: currentModeRef.current,
      pointerWorld: activePointerWorld
        ? [activePointerWorld.x, activePointerWorld.y, activePointerWorld.z]
        : [0, 0, 0],
      pointerVelocity: activePointerVel
        ? [activePointerVel.x, activePointerVel.y, activePointerVel.z]
        : [0, 0, 0],
      pointerActive: activePointerWeight > 0.1,
      forceWeights: activeForceWeights,
      shockwaveOrigin: activeShockOrigin
        ? [activeShockOrigin.x, activeShockOrigin.y, activeShockOrigin.z]
        : [0, 0, 0],
      shockwaveProgress: activeShockProgress,
      shockwaveStrength: activeShockStrength,
    });

    textureRef.current = output.positionTexture;

    if (output.backend === "cpu") {
      const firstChild = groupRef.current?.children[0] as
        | THREE.Points
        | undefined;
      const posAttr = firstChild?.geometry.getAttribute("position");
      if (posAttr instanceof THREE.BufferAttribute) {
        posAttr.needsUpdate = true;
      }
    }
  });

  const targetMode = getParticleModeTarget(mode);
  const useGpu = allowGpu && gpuCompute.supported && !reducedMotion;

  return (
    <group ref={groupRef} name="void-particle-ecosystem">
      <ParticleFamilyLayer
        category="core"
        bundle={bundle}
        sharedAttributes={sharedAttributes}
        reducedMotion={reducedMotion}
        energyGain={targetMode.energyGain}
        swirlStrength={targetMode.swirlStrength}
        pixelRatio={pixelRatio}
        useGpuTexture={useGpu}
        positionTextureRef={textureRef}
        pointerWorld={pointerWorld}
        pointerActive={pointerActive}
        opacityScale={opacityScale}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        modeTargetRef={currentModeRef}
      />

      <MembraneParticles
        bundle={bundle}
        sharedAttributes={sharedAttributes}
        reducedMotion={reducedMotion}
        energyGain={targetMode.energyGain}
        swirlStrength={targetMode.swirlStrength}
        pixelRatio={pixelRatio}
        useGpuTexture={useGpu}
        positionTextureRef={textureRef}
        pointerWorld={pointerWorld}
        pointerActive={pointerActive}
        opacityScale={opacityScale}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        modeTargetRef={currentModeRef}
      />

      <OrbitParticles
        bundle={bundle}
        sharedAttributes={sharedAttributes}
        reducedMotion={reducedMotion}
        energyGain={targetMode.energyGain}
        swirlStrength={targetMode.swirlStrength}
        pixelRatio={pixelRatio}
        useGpuTexture={useGpu}
        positionTextureRef={textureRef}
        pointerWorld={pointerWorld}
        pointerActive={pointerActive}
        opacityScale={opacityScale}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        modeTargetRef={currentModeRef}
      />

      <InteractionParticles
        bundle={bundle}
        sharedAttributes={sharedAttributes}
        reducedMotion={reducedMotion}
        energyGain={targetMode.energyGain}
        swirlStrength={targetMode.swirlStrength}
        pixelRatio={pixelRatio}
        useGpuTexture={useGpu}
        positionTextureRef={textureRef}
        pointerWorld={pointerWorld}
        pointerActive={pointerActive}
        opacityScale={opacityScale}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        modeTargetRef={currentModeRef}
      />
    </group>
  );
}
