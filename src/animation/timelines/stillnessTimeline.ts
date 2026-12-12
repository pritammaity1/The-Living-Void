import type { Timeline } from "animejs";

import { createEditorialRevealTimeline } from "../anime/animationPresets";

export function runStillnessTimeline(
  root: HTMLElement,
  reducedMotion = false,
): Timeline | null {
  return createEditorialRevealTimeline({
    root,
    reducedMotion,
    durationMs: 740,
    staggerMs: 95,
    ease: "outSine",
    extraSelector: ".primary-button",
  });
}
