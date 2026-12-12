export type SeededRandomFn = () => number;

/**
 * Deterministic Mulberry32 PRNG producing floats in [0, 1).
 */
export function createSeededRandom(seed: number): SeededRandomFn {
  let state = Number.isFinite(seed) ? Math.trunc(seed) >>> 0 : 1;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(
  rng: SeededRandomFn,
  min: number,
  max: number,
): number {
  return min + (max - min) * rng();
}

export function randomInt(
  rng: SeededRandomFn,
  minInclusive: number,
  maxInclusive: number,
): number {
  const low = Math.ceil(minInclusive);
  const high = Math.floor(maxInclusive);
  if (high <= low) {
    return low;
  }
  return Math.floor(rng() * (high - low + 1)) + low;
}

/**
 * Uniformly samples a point on the surface of a sphere of `radius`.
 */
export function randomOnSphere(
  rng: SeededRandomFn,
  radius = 1,
): [number, number, number] {
  const u = rng();
  const v = rng();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const sinPhi = Math.sin(phi);

  return [
    radius * sinPhi * Math.cos(theta),
    radius * sinPhi * Math.sin(theta),
    radius * Math.cos(phi),
  ];
}

/**
 * Uniformly samples a point inside the volume of a sphere of `radius`.
 */
export function randomInSphere(
  rng: SeededRandomFn,
  radius = 1,
): [number, number, number] {
  const direction = randomOnSphere(rng, 1);
  const radialScale = radius * Math.cbrt(rng());
  return [
    direction[0] * radialScale,
    direction[1] * radialScale,
    direction[2] * radialScale,
  ];
}
