import type {
  QualityPreference,
  QualityProfileConfig,
  QualityTier,
} from "../../types/rendering.types";

export const QUALITY_PROFILES: Record<QualityTier, QualityProfileConfig> = {
  low: {
    tier: "low",
    label: "Performance",
    dprRange: [1, 1.25],
    particleBudget: 2304,
    geometryResolutionScale: 0.76,
    enablePostEffects: false,
    enableGpuSimulation: false,
    splashCursorScale: 0.65,
  },
  medium: {
    tier: "medium",
    label: "Balanced",
    dprRange: [1, 1.5],
    particleBudget: 5184,
    geometryResolutionScale: 0.96,
    enablePostEffects: true,
    enableGpuSimulation: true,
    splashCursorScale: 0.9,
  },
  high: {
    tier: "high",
    label: "High Quality",
    dprRange: [1, 1.75],
    particleBudget: 10000,
    geometryResolutionScale: 1.28,
    enablePostEffects: true,
    enableGpuSimulation: true,
    splashCursorScale: 1,
  },
};

export const QUALITY_HYSTERESIS = {
  sampleWindowSize: 60,
  minSamplesBeforeAdapt: 30,
  longFrameThresholdMs: 30,
  degradeAverageFrameMs: 30,
  degradeLongFrameRatio: 0.38,
  recoverAverageFrameMs: 18,
  recoverLongFrameRatio: 0.08,
  cooldownMs: 5500,
} as const;

export function resolveInitialTierForPreference(
  preference: QualityPreference,
  recommendedTier: QualityTier,
  canUseWebGL2: boolean,
): { tier: QualityTier; notice: string | null } {
  if (preference === "performance") {
    return { tier: "low", notice: null };
  }

  if (preference === "high") {
    if (!canUseWebGL2) {
      return {
        tier: "medium",
        notice: "WebGL2 is unavailable; high quality adjusted to balanced.",
      };
    }
    return { tier: "high", notice: null };
  }

  return { tier: recommendedTier, notice: null };
}
