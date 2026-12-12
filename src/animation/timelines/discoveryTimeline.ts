import type { Timeline } from "animejs";

import { createEditorialRevealTimeline } from "../anime/animationPresets";

export function runDiscoveryTimeline(
  root: HTMLElement,
  reducedMotion = false,
): Timeline | null {
  return createEditorialRevealTimeline({
    root,
    reducedMotion,
    durationMs: 560,
    staggerMs: 70,
    ease: "outCubic",
  });
}
