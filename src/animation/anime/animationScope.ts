import { createScope, type Scope } from "animejs";

export interface VoidAnimationScopeHandle {
  scope: Scope | null;
  revert: () => void;
}

/**
 * Creates a DOM-scoped Anime.js v4 animation container tied to a root element.
 */
export function createVoidAnimationScope(
  root: HTMLElement | null,
  setup: (scope: Scope) => void,
): VoidAnimationScopeHandle {
  if (!root || typeof window === "undefined") {
    return {
      scope: null,
      revert: () => {},
    };
  }

  const scope = createScope({ root }).add((self) => {
    if (self) {
      setup(self);
    }
  });

  return {
    scope,
    revert: () => {
      scope.revert();
    },
  };
}
