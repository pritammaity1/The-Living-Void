import type {
  ParticleCategory,
  ParticleCategoryAllocation,
  ParticleMode,
  ParticleModeTarget,
  ParticleSimulationConfig,
} from "../../../types/particle.types";

export const PARTICLE_SIMULATION_CONFIG: ParticleSimulationConfig = {
  seed: 4242,
  totalCount: 6400,
  textureSize: 80,
  damping: 0.935,
  maxSpeed: 4.6,
  returnStrength: 0.88,
};

export const PARTICLE_ALLOCATIONS: Record<
  ParticleCategory,
  Omit<ParticleCategoryAllocation, "count"> & { ratio: number }
> = {
  core: {
    category: "core",
    ratio: 0.18,
    baseSize: 0.9,
    colorHex: "#7863ce",
    opacity: 0.68,
  },
  membrane: {
    category: "membrane",
    ratio: 0.28,
    baseSize: 0.78,
    colorHex: "#b8a9ff",
    opacity: 0.6,
  },
  orbit: {
    category: "orbit",
    ratio: 0.4,
    baseSize: 0.68,
    colorHex: "#7863ce",
    opacity: 0.46,
  },
  interaction: {
    category: "interaction",
    ratio: 0.14,
    baseSize: 0.98,
    colorHex: "#42c9e8",
    opacity: 0.75,
  },
};

export const PARTICLE_MODE_TARGETS: Record<ParticleMode, ParticleModeTarget> = {
  organic: {
    mode: "organic",
    radialExpansion: 0.96,
    swirlStrength: 0.38,
    turbulence: 0.22,
    cohesion: 0.86,
    energyGain: 0.5,
  },
  energy: {
    mode: "energy",
    radialExpansion: 1.24,
    swirlStrength: 1.45,
    turbulence: 0.68,
    cohesion: 0.62,
    energyGain: 1.65,
  },
  fracture: {
    mode: "fracture",
    radialExpansion: 2.15,
    swirlStrength: 0.2,
    turbulence: 2.15,
    cohesion: 0.16,
    energyGain: 1.25,
  },
  spiral: {
    mode: "spiral",
    radialExpansion: 1.32,
    swirlStrength: 4.2,
    turbulence: 0.36,
    cohesion: 0.76,
    energyGain: 1.05,
  },
};

export function allocateParticleCounts(
  totalBudget: number,
): Record<ParticleCategory, number> {
  const safeTotal = Math.max(100, Math.round(totalBudget));
  const core = Math.round(safeTotal * PARTICLE_ALLOCATIONS.core.ratio);
  const membrane = Math.round(safeTotal * PARTICLE_ALLOCATIONS.membrane.ratio);
  const orbit = Math.round(safeTotal * PARTICLE_ALLOCATIONS.orbit.ratio);
  const interaction = Math.max(1, safeTotal - core - membrane - orbit);

  return { core, membrane, orbit, interaction };
}
