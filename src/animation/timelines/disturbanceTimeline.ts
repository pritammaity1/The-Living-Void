import type { Timeline } from "animejs";

import { createEditorialRevealTimeline } from "../anime/animationPresets";

export function runDisturbanceTimeline(
  root: HTMLElement,
  reducedMotion = false,
): Timeline | null {
  return createEditorialRevealTimeline({
    root,
    reducedMotion,
    durationMs: 480,
    staggerMs: 55,
    ease: "outQuart",
  });
}
