export const GEOMETRY_CONFIG = {
  minGridResolution: 22,
  maxGridResolution: 64,
  defaultGridResolution: 42,
  membraneResolutionFactor: 0.96,
  primaryFilamentRadius: 0.0068,
  secondaryFilamentRadius: 0.0038,
  primaryTubularSegments: 56,
  secondaryTubularSegments: 36,
  filamentRadialSegments: 7,
} as const;

export function resolveGridResolution(
  baseResolution: number,
  resolutionScale = 1,
): number {
  const scaled = Math.round(baseResolution * resolutionScale);
  return Math.min(
    GEOMETRY_CONFIG.maxGridResolution,
    Math.max(GEOMETRY_CONFIG.minGridResolution, scaled),
  );
}
