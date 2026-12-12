import { useEffect, useRef, type RefObject } from "react";
import type { Scope } from "animejs";

import { createVoidAnimationScope } from "../anime/animationScope";

/**
 * Attaches an Anime.js v4 scope to a container ref and reverts on unmount/dependency change.
 */
export function useAnimeScope<TElement extends HTMLElement = HTMLElement>(
  setup: (scope: Scope, root: TElement) => void,
  deps: readonly unknown[] = [],
): RefObject<TElement | null> {
  const rootRef = useRef<TElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }

    const handle = createVoidAnimationScope(root, (scope) => {
      setup(scope, root);
    });

    return () => {
      handle.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return rootRef;
}
