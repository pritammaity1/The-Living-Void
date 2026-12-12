export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface OrganismLobeSpec {
  id: string;
  role: "primary" | "rear";
  center: [number, number, number];
  radius: number;
  blendSmoothness: number;
  weight: number;
}

export interface OrganismRecessSpec {
  center: [number, number, number];
  radius: number;
  depth: number;
  softness: number;
}

export interface OrganismAnatomyConfig {
  seed: number;
  gridResolution: number;
  boundsHalfExtent: number;
  isoLevel: number;
  lobes: readonly OrganismLobeSpec[];
  recess: OrganismRecessSpec;
  membraneScale: number;
  membraneShellOffset: number;
  primaryFilamentCount: number;
  secondaryFilamentCount: number;
}

export interface FilamentCurveSpec {
  id: string;
  tier: "primary" | "secondary";
  controlPoints: readonly [number, number, number][];
  radius: number;
  tubularSegments: number;
  radialSegments: number;
}

export interface OrganismRuntimeState {
  breathPhase: number;
  energyLevel: number;
  disturbanceLevel: number;
  membraneTension: number;
  filamentActivity: number;
  recessGlow: number;
  convergenceBlend: number;
}

export interface GeneratedGeometryMetrics {
  vertexCount: number;
  triangleCount: number;
  boundingRadius: number;
  isValid: boolean;
}
