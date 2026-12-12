import type { Timeline } from "animejs";

import { createEditorialRevealTimeline } from "../anime/animationPresets";

export function runCoreTimeline(
  root: HTMLElement,
  reducedMotion = false,
): Timeline | null {
  return createEditorialRevealTimeline({
    root,
    reducedMotion,
    durationMs: 580,
    staggerMs: 75,
    ease: "outCubic",
    extraSelector: ".core-annotations__item",
  });
}
