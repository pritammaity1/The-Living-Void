import { createTimeline, stagger, type Timeline } from "animejs";

import { ANIME_CONFIG } from "./animeConfig";

export interface EditorialRevealOptions {
  root: HTMLElement;
  reducedMotion?: boolean;
  staggerMs?: number;
  durationMs?: number;
  ease?: string;
  extraSelector?: string;
}

/**
 * Builds a staggered editorial reveal timeline for a scene section's DOM nodes.
 */
export function createEditorialRevealTimeline({
  root,
  reducedMotion = false,
  staggerMs = ANIME_CONFIG.staggerMs,
  durationMs = ANIME_CONFIG.revealDurationMs,
  ease = ANIME_CONFIG.defaultEase,
  extraSelector,
}: EditorialRevealOptions): Timeline | null {
  const lineBlocks = Array.from(
    root.querySelectorAll<HTMLElement>(".experience-section__title .block"),
  );
  const targets = Array.from(
    root.querySelectorAll<HTMLElement>(
      [
        ".scene-label",
        lineBlocks.length === 0 ? ".experience-section__title" : "",
        ".experience-section__description",
        ".experience-section__controls",
        ".interaction-hint",
        ".core-annotations",
        extraSelector,
      ]
        .filter(Boolean)
        .join(", "),
    ),
  );

  const allAnimated =
    lineBlocks.length > 0 ? [targets[0], ...lineBlocks, ...targets.slice(1)].filter(Boolean) : targets;

  if (allAnimated.length === 0) {
    return null;
  }

  if (reducedMotion) {
    for (const el of allAnimated) {
      el.style.opacity = "1";
      el.style.transform = "translate3d(0, 0, 0)";
    }
    return null;
  }

  const timeline = createTimeline({
    defaults: {
      duration: durationMs,
      ease,
    },
  });

  timeline.add(allAnimated, {
    opacity: [0, 1],
    translateY: [ANIME_CONFIG.translateYOffsetPx, 0],
    delay: stagger(staggerMs),
  });

  return timeline;
}
