import type { ViewportDimensions } from "../../types/rendering.types";

export function resolveViewportBreakpoint(
  width: number,
): ViewportDimensions["breakpoint"] {
  if (width < 390) {
    return "xs";
  }
  if (width < 768) {
    return "mobile";
  }
  if (width < 1024) {
    return "tablet";
  }
  if (width < 1440) {
    return "desktop";
  }
  return "wide";
}

export function readViewportDimensions(): ViewportDimensions {
  if (typeof window === "undefined") {
    return {
      width: 1366,
      height: 768,
      dpr: 1,
      breakpoint: "desktop",
    };
  }

  const width = window.innerWidth || 1366;
  const height = window.innerHeight || 768;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  return {
    width,
    height,
    dpr,
    breakpoint: resolveViewportBreakpoint(width),
  };
}

export function subscribeToViewport(
  onChange: (dimensions: ViewportDimensions) => void,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let rafId = 0;
  let lastWidth = window.innerWidth;
  let lastHeight = window.innerHeight;
  let lastDpr = window.devicePixelRatio;

  const handleResize = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
    }
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const nextDpr = window.devicePixelRatio;
      if (
        nextWidth !== lastWidth ||
        nextHeight !== lastHeight ||
        nextDpr !== lastDpr
      ) {
        lastWidth = nextWidth;
        lastHeight = nextHeight;
        lastDpr = nextDpr;
        onChange(readViewportDimensions());
      }
    });
  };

  window.addEventListener("resize", handleResize, { passive: true });
  window.addEventListener("orientationchange", handleResize, { passive: true });

  return () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
    }
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("orientationchange", handleResize);
  };
}
