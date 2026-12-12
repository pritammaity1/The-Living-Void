import type { Timeline } from "animejs";

import { createEditorialRevealTimeline } from "../anime/animationPresets";

export function runConvergenceTimeline(
  root: HTMLElement,
  reducedMotion = false,
): Timeline | null {
  return createEditorialRevealTimeline({
    root,
    reducedMotion,
    durationMs: 620,
    staggerMs: 75,
    ease: "outQuint",
    extraSelector: ".mode-selector",
  });
}
