import * as THREE from "three";

import type {
  QualityTier,
  WebGLCapabilityReport,
} from "../../types/rendering.types";
import { clamp } from "../../utils/math/interpolation";

export interface VoidRendererConfig {
  antialias: boolean;
  alpha: boolean;
  depth: boolean;
  stencil: boolean;
  powerPreference: WebGLPowerPreference;
  dprBounds: readonly [number, number];
  toneMapping: THREE.ToneMapping;
  toneMappingExposure: number;
}

const DPR_BY_TIER: Record<QualityTier, readonly [number, number]> = {
  low: [1, 1.25],
  medium: [1, 1.5],
  high: [1, 2],
};

export function createVoidRendererConfig(
  tier: QualityTier,
  capabilities?: WebGLCapabilityReport | null,
): VoidRendererConfig {
  const isLowTier = tier === "low";
  const canAntialias = !isLowTier && (capabilities?.hasWebGL2 ?? true);

  return {
    antialias: canAntialias,
    alpha: true,
    depth: true,
    stencil: false,
    powerPreference: isLowTier ? "default" : "high-performance",
    dprBounds: DPR_BY_TIER[tier],
    toneMapping: THREE.ACESFilmicToneMapping,
    toneMappingExposure: tier === "high" ? 1.12 : 1.05,
  };
}

export function resolveClampedDpr(
  tier: QualityTier,
  devicePixelRatio: number,
): number {
  const [minDpr, maxDpr] = DPR_BY_TIER[tier];
  const safeDpr = Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1;
  return clamp(safeDpr, minDpr, maxDpr);
}

export function applyRendererQuality(
  renderer: THREE.WebGLRenderer,
  tier: QualityTier,
  devicePixelRatio: number,
): void {
  const config = createVoidRendererConfig(tier);
  renderer.setPixelRatio(resolveClampedDpr(tier, devicePixelRatio));
  renderer.toneMapping = config.toneMapping;
  renderer.toneMappingExposure = config.toneMappingExposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
