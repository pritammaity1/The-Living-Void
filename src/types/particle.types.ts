import type { ConvergenceMode } from "./experience.types";

export type ParticleCategory =
  | "core"
  | "membrane"
  | "orbit"
  | "interaction";

export type ParticleMode = ConvergenceMode;

export type ParticleSimulationBackend =
  | "gpu"
  | "cpu"
  | "reduced"
  | "disabled";

export interface ParticleCategoryAllocation {
  category: ParticleCategory;
  count: number;
  baseSize: number;
  colorHex: string;
  opacity: number;
}

export interface ParticleSeedRecord {
  index: number;
  category: ParticleCategory;
  basePosition: [number, number, number];
  homeDirection: [number, number, number];
  orbitRadius: number;
  orbitSpeed: number;
  phaseOffset: number;
  scale: number;
}

export interface ParticleBufferAttributes {
  positions: Float32Array;
  velocities: Float32Array;
  homes: Float32Array;
  seeds: Float32Array;
  categories: Float32Array;
  count: number;
}

export interface ParticleModeTarget {
  mode: ParticleMode;
  radialExpansion: number;
  swirlStrength: number;
  turbulence: number;
  cohesion: number;
  energyGain: number;
}

export interface ParticleSimulationConfig {
  seed: number;
  totalCount: number;
  textureSize: number;
  damping: number;
  maxSpeed: number;
  returnStrength: number;
}
