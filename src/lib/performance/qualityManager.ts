import type {
  QualityPreference,
  QualityProfileConfig,
  QualityTier,
  WebGLCapabilityReport,
} from "../../types/rendering.types";
import { FrameMonitor } from "./frameMonitor";
import {
  QUALITY_HYSTERESIS,
  QUALITY_PROFILES,
  resolveInitialTierForPreference,
} from "./performanceConfig";

export interface QualityAdaptationResult {
  tier: QualityTier;
  profile: QualityProfileConfig;
  changed: boolean;
  notice: string | null;
}

const TIER_ORDER: readonly QualityTier[] = ["low", "medium", "high"];

export class QualityManager {
  private preference: QualityPreference = "auto";
  private activeTier: QualityTier = "medium";
  private ceilingTier: QualityTier = "high";
  private lastAdaptationAt = 0;
  private readonly monitor: FrameMonitor;

  constructor(initialTier: QualityTier = "medium") {
    this.activeTier = initialTier;
    this.monitor = new FrameMonitor();
  }

  configure(options: {
    preference: QualityPreference;
    recommendedTier: QualityTier;
    capabilities?: WebGLCapabilityReport | null;
  }): QualityAdaptationResult {
    this.preference = options.preference;
    const canUseWebGL2 = options.capabilities?.hasWebGL2 ?? true;
    this.ceilingTier = canUseWebGL2 ? "high" : "medium";

    const resolved = resolveInitialTierForPreference(
      options.preference,
      options.recommendedTier,
      canUseWebGL2,
    );

    const changed = resolved.tier !== this.activeTier;
    this.activeTier = resolved.tier;
    this.monitor.reset();

    return {
      tier: this.activeTier,
      profile: QUALITY_PROFILES[this.activeTier],
      changed,
      notice: resolved.notice,
    };
  }

  recordFrame(deltaMs: number): void {
    this.monitor.recordFrame(deltaMs);
  }

  evaluate(nowMs: number): QualityAdaptationResult {
    const snapshot = this.monitor.getSnapshot();

    if (this.preference !== "auto") {
      return {
        tier: this.activeTier,
        profile: QUALITY_PROFILES[this.activeTier],
        changed: false,
        notice: null,
      };
    }

    if (
      snapshot.sampleCount < QUALITY_HYSTERESIS.minSamplesBeforeAdapt ||
      nowMs - this.lastAdaptationAt < QUALITY_HYSTERESIS.cooldownMs
    ) {
      return {
        tier: this.activeTier,
        profile: QUALITY_PROFILES[this.activeTier],
        changed: false,
        notice: null,
      };
    }

    const currentIndex = TIER_ORDER.indexOf(this.activeTier);
    const ceilingIndex = TIER_ORDER.indexOf(this.ceilingTier);

    const shouldDegrade =
      snapshot.averageFrameMs > QUALITY_HYSTERESIS.degradeAverageFrameMs ||
      snapshot.longFrameRatio > QUALITY_HYSTERESIS.degradeLongFrameRatio;

    if (shouldDegrade && currentIndex > 0) {
      this.activeTier = TIER_ORDER[currentIndex - 1];
      this.lastAdaptationAt = nowMs;
      this.monitor.reset();
      return {
        tier: this.activeTier,
        profile: QUALITY_PROFILES[this.activeTier],
        changed: true,
        notice: null,
      };
    }

    const shouldRecover =
      snapshot.averageFrameMs < QUALITY_HYSTERESIS.recoverAverageFrameMs &&
      snapshot.longFrameRatio < QUALITY_HYSTERESIS.recoverLongFrameRatio;

    if (shouldRecover && currentIndex < ceilingIndex) {
      this.activeTier = TIER_ORDER[currentIndex + 1];
      this.lastAdaptationAt = nowMs;
      this.monitor.reset();
      return {
        tier: this.activeTier,
        profile: QUALITY_PROFILES[this.activeTier],
        changed: true,
        notice: null,
      };
    }

    return {
      tier: this.activeTier,
      profile: QUALITY_PROFILES[this.activeTier],
      changed: false,
      notice: null,
    };
  }

  getActiveProfile(): QualityProfileConfig {
    return QUALITY_PROFILES[this.activeTier];
  }

  getAverageFps(): number {
    return this.monitor.getSnapshot().estimatedFps;
  }
}
