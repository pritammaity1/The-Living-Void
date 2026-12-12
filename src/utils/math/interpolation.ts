/**
 * Clamps a numeric value to the inclusive [min, max] interval.
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  if (min > max) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Linearly interpolates between `start` and `end` by `t` (clamped to [0, 1]).
 */
export function lerp(start: number, end: number, t: number): number {
  const safeT = clamp(t, 0, 1);
  return start + (end - start) * safeT;
}

/**
 * Returns the normalized [0, 1] position of `value` between `start` and `end`.
 */
export function inverseLerp(start: number, end: number, value: number): number {
  if (start === end || !Number.isFinite(value)) {
    return 0;
  }
  return clamp((value - start) / (end - start), 0, 1);
}

/**
 * Remaps `value` from [inMin, inMax] to [outMin, outMax].
 */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const t = inverseLerp(inMin, inMax, value);
  return lerp(outMin, outMax, t);
}

/**
 * Hermite smoothstep interpolation between edge0 and edge1.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = inverseLerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

/**
 * Ken Perlin's fifth-order smootherstep interpolation.
 */
export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = inverseLerp(edge0, edge1, x);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Frame-rate-independent exponential damping toward `target`.
 */
export function damp(
  current: number,
  target: number,
  lambda: number,
  deltaSeconds: number,
): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return current;
  }
  const safeLambda = Math.max(0, lambda);
  const factor = 1 - Math.exp(-safeLambda * deltaSeconds);
  return current + (target - current) * factor;
}

/**
 * Linearly interpolates between two 3D tuples.
 */
export function lerpTuple3(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const safeT = clamp(t, 0, 1);
  return [
    from[0] + (to[0] - from[0]) * safeT,
    from[1] + (to[1] - from[1]) * safeT,
    from[2] + (to[2] - from[2]) * safeT,
  ];
}
