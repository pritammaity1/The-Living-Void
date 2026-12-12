import { clamp } from "./interpolation";

export type Vector3Tuple = [number, number, number];

export function vec3Add(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): Vector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function vec3Subtract(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): Vector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function vec3Scale(
  v: readonly [number, number, number],
  scalar: number,
): Vector3Tuple {
  if (!Number.isFinite(scalar)) {
    return [0, 0, 0];
  }
  return [v[0] * scalar, v[1] * scalar, v[2] * scalar];
}

export function vec3LengthSq(v: readonly [number, number, number]): number {
  return v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
}

export function vec3Length(v: readonly [number, number, number]): number {
  return Math.sqrt(vec3LengthSq(v));
}

export function vec3Distance(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return vec3Length(vec3Subtract(a, b));
}

export function vec3Dot(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function vec3Cross(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): Vector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Normalizes a 3D vector, safely returning `[0, 0, 0]` for zero-length or non-finite inputs.
 */
export function vec3Normalize(
  v: readonly [number, number, number],
): Vector3Tuple {
  const len = vec3Length(v);
  if (!Number.isFinite(len) || len <= 1e-8) {
    return [0, 0, 0];
  }
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function vec3Lerp(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): Vector3Tuple {
  const safeT = clamp(t, 0, 1);
  return [
    a[0] + (b[0] - a[0]) * safeT,
    a[1] + (b[1] - a[1]) * safeT,
    a[2] + (b[2] - a[2]) * safeT,
  ];
}

export function vec3ClampMagnitude(
  v: readonly [number, number, number],
  maxMagnitude: number,
): Vector3Tuple {
  if (!Number.isFinite(maxMagnitude) || maxMagnitude <= 0) {
    return [0, 0, 0];
  }
  const len = vec3Length(v);
  if (len <= maxMagnitude || len <= 1e-8) {
    return [v[0], v[1], v[2]];
  }
  const scale = maxMagnitude / len;
  return [v[0] * scale, v[1] * scale, v[2] * scale];
}
