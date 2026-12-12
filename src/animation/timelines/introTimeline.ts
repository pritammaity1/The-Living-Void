import { createTimeline, stagger, type Timeline } from "animejs";

import { ANIME_CONFIG } from "../anime/animeConfig";

export function runIntroTimeline(
  root: HTMLElement,
  reducedMotion = false,
): Timeline | null {
  const items = Array.from(
    root.querySelectorAll<HTMLElement>(
      ".site-header__identity, .site-header__descriptor, .scene-progress__item",
    ),
  );

  if (items.length === 0) {
    return null;
  }

  if (reducedMotion) {
    for (const el of items) {
      el.style.opacity = "1";
    }
    return null;
  }

  return createTimeline({
    defaults: {
      duration: ANIME_CONFIG.introDurationMs,
      ease: ANIME_CONFIG.organicEase,
    },
  }).add(items, {
    opacity: [0, 1],
    delay: stagger(45),
  });
}
