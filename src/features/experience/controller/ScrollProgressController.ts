import { clamp } from "../../../utils/math/interpolation";

export type ScrollProgressListener = (normalizedProgress: number) => void;

const SCROLL_DAMP_LAMBDA = 9.2;

/**
 * Shared sub-pixel float scroll progress updated by ScrollProgressController
 * so Three.js camera/scenes never trigger per-frame DOM scrollHeight reflows.
 */
let liveSmoothScrollProgress = 0;

export function getLiveScrollProgress(): number {
  return liveSmoothScrollProgress;
}

/**
 * Coordinates smooth delta-time exponential wheel inertia (Lenis-style math)
 * over native vertical scroll without layout reflows or browser hijack.
 */
export class ScrollProgressController {
  private rafId = 0;
  private wheelRafId = 0;
  private isListening = false;
  private lastScrollProgress = 0;
  private targetScrollY = 0;
  private currentScrollY = 0;
  private cachedMaxScroll = 0;
  private lastTickTime = 0;
  private isWheelAnimating = false;
  private resizeObserver: ResizeObserver | null = null;
  private listener: ScrollProgressListener | null = null;

  start(onProgress: ScrollProgressListener): void {
    if (this.isListening || typeof window === "undefined") {
      return;
    }

    this.listener = onProgress;
    this.isListening = true;
    this.updateCachedMaxScroll();
    this.currentScrollY = window.scrollY;
    this.targetScrollY = window.scrollY;

    window.addEventListener("scroll", this.handleScroll, { passive: true });
    window.addEventListener("resize", this.handleResize, { passive: true });
    window.addEventListener("wheel", this.handleWheel, { passive: false });
    window.addEventListener("void:scroll-to", this.handleScrollToEvent);

    if (typeof ResizeObserver !== "undefined" && typeof document !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateCachedMaxScroll();
      });
      this.resizeObserver.observe(document.documentElement);
    }

    this.emitCurrentProgress();
  }

  stop(): void {
    if (!this.isListening || typeof window === "undefined") {
      return;
    }

    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.wheelRafId !== 0) {
      cancelAnimationFrame(this.wheelRafId);
      this.wheelRafId = 0;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.isWheelAnimating = false;

    window.removeEventListener("scroll", this.handleScroll);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("void:scroll-to", this.handleScrollToEvent);
    this.isListening = false;
    this.listener = null;
  }

  readNormalizedProgress(): number {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return 0;
    }

    const scrollHeight = document.documentElement.scrollHeight;
    const viewportHeight = window.innerHeight;
    const maxScroll = Math.max(0, scrollHeight - viewportHeight);

    if (maxScroll <= 1) {
      return 0;
    }

    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  getLastProgress(): number {
    return this.lastScrollProgress;
  }

  scrollToTop(reducedMotion = false): void {
    if (typeof window === "undefined") {
      return;
    }

    if (this.wheelRafId !== 0) {
      cancelAnimationFrame(this.wheelRafId);
      this.wheelRafId = 0;
    }
    this.isWheelAnimating = false;
    this.targetScrollY = 0;
    this.currentScrollY = 0;
    liveSmoothScrollProgress = 0;

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  private updateCachedMaxScroll(): void {
    if (typeof window === "undefined" || typeof document === "undefined") {
      this.cachedMaxScroll = 0;
      return;
    }
    this.cachedMaxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
  }

  private emitCurrentProgress(): void {
    const progress = this.readNormalizedProgress();
    this.lastScrollProgress = progress;
    liveSmoothScrollProgress = progress;
    this.listener?.(progress);
  }

  private handleResize = (): void => {
    this.updateCachedMaxScroll();
    this.handleScroll();
  };

  private handleWheel = (event: WheelEvent): void => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      Math.abs(event.deltaY) < Math.abs(event.deltaX)
    ) {
      return;
    }
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      return;
    }

    this.updateCachedMaxScroll();
    const maxScroll = this.cachedMaxScroll;
    if (maxScroll <= 1) {
      return;
    }

    event.preventDefault();
    if (!this.isWheelAnimating) {
      this.currentScrollY = window.scrollY;
      this.targetScrollY = window.scrollY;
      this.lastTickTime = performance.now();
    }

    const stepPx =
      event.deltaMode === 1
        ? event.deltaY * 32
        : event.deltaMode === 2
          ? event.deltaY * window.innerHeight * 0.85
          : event.deltaY;

    this.targetScrollY = clamp(this.targetScrollY + stepPx, 0, maxScroll);
    if (!this.isWheelAnimating) {
      this.isWheelAnimating = true;
      this.wheelRafId = requestAnimationFrame(this.tickWheelInertia);
    }
  };

  private tickWheelInertia = (now: number): void => {
    this.wheelRafId = 0;
    if (!this.isListening) {
      this.isWheelAnimating = false;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickTime) / 1000));
    this.lastTickTime = now;
    const maxScroll = this.cachedMaxScroll;

    const diff = this.targetScrollY - this.currentScrollY;
    if (Math.abs(diff) <= 0.35) {
      this.currentScrollY = this.targetScrollY;
      window.scrollTo({ top: this.currentScrollY, behavior: "auto" });
      if (maxScroll > 1) {
        const progress = clamp(this.currentScrollY / maxScroll, 0, 1);
        liveSmoothScrollProgress = progress;
        this.lastScrollProgress = progress;
        this.listener?.(progress);
      }
      this.isWheelAnimating = false;
      return;
    }

    // Frame-rate-independent exponential decay (Lenis lerp formula)
    const alpha = 1 - Math.exp(-SCROLL_DAMP_LAMBDA * dt);
    this.currentScrollY += diff * alpha;
    window.scrollTo({ top: this.currentScrollY, behavior: "auto" });

    if (maxScroll > 1) {
      const floatProgress = clamp(this.currentScrollY / maxScroll, 0, 1);
      liveSmoothScrollProgress = floatProgress;
      this.lastScrollProgress = floatProgress;
      this.listener?.(floatProgress);
    }

    this.wheelRafId = requestAnimationFrame(this.tickWheelInertia);
  };

  private handleScrollToEvent = (event: Event): void => {
    const custom = event as CustomEvent<{ id?: string; top?: number }>;
    this.updateCachedMaxScroll();
    const maxScroll = this.cachedMaxScroll;
    let target = typeof custom.detail?.top === "number" ? custom.detail.top : 0;

    if (custom.detail?.id && typeof document !== "undefined") {
      const targetEl = document.getElementById(custom.detail.id);
      if (!targetEl) {
        return;
      }
      target = targetEl.offsetTop;
    }

    const clampedTarget = clamp(target, 0, maxScroll);
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      this.isWheelAnimating = false;
      this.currentScrollY = clampedTarget;
      this.targetScrollY = clampedTarget;
      window.scrollTo({ top: clampedTarget, behavior: "auto" });
      this.emitCurrentProgress();
      return;
    }

    if (!this.isWheelAnimating) {
      this.currentScrollY = window.scrollY;
      this.lastTickTime = performance.now();
      this.isWheelAnimating = true;
      this.wheelRafId = requestAnimationFrame(this.tickWheelInertia);
    }
    this.targetScrollY = clampedTarget;
  };

  private handleScroll = (): void => {
    if (this.isWheelAnimating) {
      return;
    }
    this.currentScrollY = window.scrollY;
    this.targetScrollY = window.scrollY;

    if (this.rafId !== 0) {
      return;
    }

    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.emitCurrentProgress();
    });
  };
}
