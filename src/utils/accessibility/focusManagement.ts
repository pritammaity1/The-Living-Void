const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Focuses an element without throwing or triggering unexpected scroll jumps.
 */
export function focusElementSafely(
  element: HTMLElement | null | undefined,
  preventScroll = true,
): boolean {
  if (!element || typeof element.focus !== "function") {
    return false;
  }

  try {
    element.focus({ preventScroll });
    return document.activeElement === element;
  } catch {
    element.focus();
    return true;
  }
}

/**
 * Scrolls to a target element while respecting reduced-motion preferences
 * and ensures keyboard focus moves reliably when programmatic navigation runs.
 */
export function scrollAndFocusTarget(
  targetId: string,
  reducedMotion = false,
): boolean {
  if (typeof document === "undefined") {
    return false;
  }

  const target = document.getElementById(targetId);
  if (!target) {
    return false;
  }

  target.scrollIntoView({
    behavior: reducedMotion ? "auto" : "smooth",
    block: "start",
  });

  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
  }

  return focusElementSafely(target, true);
}

export function getFocusableElements(container: ParentNode): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((el) => !el.hasAttribute("aria-hidden") && el.offsetParent !== null);
}
