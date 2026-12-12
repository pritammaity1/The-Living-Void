import { useMemo } from "react";

import type { QualityTier } from "../types/rendering.types";
import { useReducedMotion } from "./useReducedMotion";
import { useViewport } from "./useViewport";

export interface DeviceQualityAssessment {
  recommendedTier: QualityTier;
  isCoarsePointer: boolean;
  isConstrainedDevice: boolean;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

function detectCoarsePointer(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(pointer: coarse)").matches;
}

/**
 * Evaluates static device capability hints separately from runtime frame timing.
 */
export function useDeviceQuality(): DeviceQualityAssessment {
  const viewport = useViewport();
  const prefersReducedMotion = useReducedMotion();

  return useMemo(() => {
    const nav =
      typeof navigator !== "undefined"
        ? (navigator as NavigatorWithMemory)
        : undefined;

    const hardwareConcurrency =
      typeof nav?.hardwareConcurrency === "number"
        ? nav.hardwareConcurrency
        : null;
    const deviceMemoryGb =
      typeof nav?.deviceMemory === "number" ? nav.deviceMemory : null;

    const isCoarsePointer = detectCoarsePointer();
    const isSmallViewport =
      viewport.breakpoint === "xs" || viewport.breakpoint === "mobile";

    const isConstrainedDevice =
      prefersReducedMotion ||
      isSmallViewport ||
      (hardwareConcurrency !== null && hardwareConcurrency <= 4) ||
      (deviceMemoryGb !== null && deviceMemoryGb <= 4);

    let recommendedTier: QualityTier = "high";
    if (prefersReducedMotion || viewport.breakpoint === "xs") {
      recommendedTier = "low";
    } else if (isConstrainedDevice || isCoarsePointer) {
      recommendedTier = "medium";
    }

    return {
      recommendedTier,
      isCoarsePointer,
      isConstrainedDevice,
      hardwareConcurrency,
      deviceMemoryGb,
    };
  }, [prefersReducedMotion, viewport.breakpoint]);
}
