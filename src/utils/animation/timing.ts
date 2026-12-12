import { clamp } from "../math/interpolation";

const MAX_SAFE_DELTA_SECONDS = 0.05;

/**
 * Clamps frame delta time to prevent simulation spikes after tab switches.
 */
export function clampDeltaSeconds(
  deltaSeconds: number,
  maxDeltaSeconds = MAX_SAFE_DELTA_SECONDS,
): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return 0;
  }
  return Math.min(deltaSeconds, Math.max(0.001, maxDeltaSeconds));
}

export function msToSeconds(ms: number): number {
  return Number.isFinite(ms) ? ms / 1000 : 0;
}

export function secondsToMs(seconds: number): number {
  return Number.isFinite(seconds) ? seconds * 1000 : 0;
}

export function computeProgress(elapsedMs: number, durationMs: number): number {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    return 1;
  }
  return clamp(elapsedMs / durationMs, 0, 1);
}

export function createDebounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  waitMs: number,
): ((...args: TArgs) => void) & { cancel: () => void } {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const debounced = (...args: TArgs) => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      timeoutId = undefined;
      fn(...args);
    }, waitMs);
  };

  debounced.cancel = () => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  return debounced;
}
