import { lerp } from "../../utils/math/interpolation";
import { PARTICLE_MODE_TARGETS } from "../void/config/particleConfig";
import type { ParticleMode, ParticleModeTarget } from "./particleTypes";

export function getParticleModeTarget(mode: ParticleMode): ParticleModeTarget {
  return PARTICLE_MODE_TARGETS[mode] ?? PARTICLE_MODE_TARGETS.organic;
}

export function interpolateParticleModeTarget(
  current: ParticleModeTarget,
  target: ParticleModeTarget,
  alpha: number,
): ParticleModeTarget {
  return {
    mode: target.mode,
    radialExpansion: lerp(current.radialExpansion, target.radialExpansion, alpha),
    swirlStrength: lerp(current.swirlStrength, target.swirlStrength, alpha),
    turbulence: lerp(current.turbulence, target.turbulence, alpha),
    cohesion: lerp(current.cohesion, target.cohesion, alpha),
    energyGain: lerp(current.energyGain, target.energyGain, alpha),
  };
}
