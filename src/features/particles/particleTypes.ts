import type * as THREE from "three";

import type { ForceFieldWeights } from "../../types/interaction.types";
import type {
  ParticleBufferAttributes,
  ParticleCategory,
  ParticleMode,
  ParticleModeTarget,
  ParticleSimulationBackend,
} from "../../types/particle.types";

export type {
  ParticleBufferAttributes,
  ParticleCategory,
  ParticleMode,
  ParticleModeTarget,
  ParticleSimulationBackend,
};

export interface ParticleCategoryRange {
  category: ParticleCategory;
  start: number;
  count: number;
}

export interface ParticleDataBundle extends ParticleBufferAttributes {
  simUvs: Float32Array;
  textureSize: number;
  ranges: Record<ParticleCategory, ParticleCategoryRange>;
}

export interface SimulationStepContext {
  time: number;
  deltaSeconds: number;
  modeTarget: ParticleModeTarget;
  pointerWorld: readonly [number, number, number];
  pointerVelocity: readonly [number, number, number];
  pointerActive: boolean;
  forceWeights: ForceFieldWeights;
  shockwaveOrigin: readonly [number, number, number];
  shockwaveProgress: number;
  shockwaveStrength: number;
}

export interface ParticleFamilyProps {
  bundle: ParticleDataBundle;
  reducedMotion?: boolean;
  energyGain?: number;
  swirlStrength?: number;
  opacity?: number;
  pixelRatio?: number;
  positionTexture?: THREE.Texture | null;
  useGpuTexture?: boolean;
  pointerWorld?: THREE.Vector3;
  pointerActive?: number;
}
