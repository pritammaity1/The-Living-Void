import type { SceneId } from "../../types/experience.types";
import type { ForceFieldParameters } from "../../types/interaction.types";

export const INTERACTION_LIMITS = {
  maxVelocity: 8.0,
  velocitySmoothing: 0.32,
  idleDecayLambda: 3.4,
  maxShockwaves: 3,
  shockwaveDurationMs: 1100,
  shockwaveMaxRadius: 2.8,
  tapMaxTravelPx: 14,
  tapMaxDurationMs: 280,
  interactiveTargetSelector:
    'button, a, input, select, textarea, [role="button"], [data-ui-interactive="true"]',
} as const;

export const SCENE_FORCE_PROFILES: Record<SceneId, ForceFieldParameters> = {
  awakening: {
    radius: 2.2,
    maxStrength: 1.4,
    falloffExponent: 1.6,
    weights: {
      attraction: 0.42,
      repulsion: 0.08,
      vortex: 0.2,
      wake: 0.25,
      distortion: 0.1,
    },
  },
  discovery: {
    radius: 2.5,
    maxStrength: 1.9,
    falloffExponent: 1.4,
    weights: {
      attraction: 0.48,
      repulsion: 0.16,
      vortex: 0.45,
      wake: 0.42,
      distortion: 0.22,
    },
  },
  core: {
    radius: 2.0,
    maxStrength: 1.6,
    falloffExponent: 1.7,
    weights: {
      attraction: 0.56,
      repulsion: 0.12,
      vortex: 0.34,
      wake: 0.22,
      distortion: 0.28,
    },
  },
  disturbance: {
    radius: 2.8,
    maxStrength: 2.6,
    falloffExponent: 1.25,
    weights: {
      attraction: 0.14,
      repulsion: 0.78,
      vortex: 0.62,
      wake: 0.54,
      distortion: 0.68,
    },
  },
  convergence: {
    radius: 2.4,
    maxStrength: 2.0,
    falloffExponent: 1.45,
    weights: {
      attraction: 0.62,
      repulsion: 0.1,
      vortex: 0.76,
      wake: 0.3,
      distortion: 0.18,
    },
  },
  stillness: {
    radius: 1.9,
    maxStrength: 0.9,
    falloffExponent: 2.0,
    weights: {
      attraction: 0.28,
      repulsion: 0.05,
      vortex: 0.14,
      wake: 0.12,
      distortion: 0.05,
    },
  },
};
