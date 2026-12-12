import * as THREE from "three";

import type {
  FilamentCurveSpec,
  OrganismAnatomyConfig,
} from "../../../types/organism.types";
import type { TransferableGeometryBuffers } from "../../../types/worker.types";
import { createSeededRandom, randomRange } from "../../../utils/math/seededRandom";
import { GEOMETRY_CONFIG } from "../config/geometryConfig";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import {
  extractTransferableBuffers,
} from "./geometryUtils";

export interface FilamentGeometryResult {
  geometry: THREE.BufferGeometry;
  curveCount: number;
}

/**
 * Builds anatomically grounded filament paths connecting lobes and the central recess.
 */
export function buildFilamentSpecs(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
): FilamentCurveSpec[] {
  const rng = createSeededRandom(anatomy.seed + 79);
  const specs: FilamentCurveSpec[] = [];
  const lobes = anatomy.lobes;

  for (let i = 0; i < anatomy.primaryFilamentCount; i += 1) {
    const startLobe = lobes[i % lobes.length];
    const endLobe = lobes[(i + 1 + (i % 2)) % lobes.length];

    const startOffset: [number, number, number] = [
      startLobe.center[0] + randomRange(rng, -0.18, 0.18),
      startLobe.center[1] + randomRange(rng, -0.18, 0.18),
      startLobe.center[2] + randomRange(rng, -0.14, 0.18),
    ];

    const endOffset: [number, number, number] = [
      endLobe.center[0] + randomRange(rng, -0.16, 0.16),
      endLobe.center[1] + randomRange(rng, -0.16, 0.16),
      endLobe.center[2] + randomRange(rng, -0.14, 0.16),
    ];

    const midA: [number, number, number] = [
      (startOffset[0] + endOffset[0]) * 0.5 + randomRange(rng, -0.22, 0.22),
      (startOffset[1] + endOffset[1]) * 0.5 + randomRange(rng, -0.22, 0.22),
      (startOffset[2] + endOffset[2]) * 0.5 + randomRange(rng, 0.12, 0.32),
    ];

    const midB: [number, number, number] = [
      (midA[0] + endOffset[0]) * 0.5 + randomRange(rng, -0.14, 0.14),
      (midA[1] + endOffset[1]) * 0.5 + randomRange(rng, -0.14, 0.14),
      (midA[2] + endOffset[2]) * 0.5 + randomRange(rng, -0.12, 0.18),
    ];

    specs.push({
      id: `primary-filament-${i}`,
      tier: "primary",
      controlPoints: [startOffset, midA, midB, endOffset],
      radius: GEOMETRY_CONFIG.primaryFilamentRadius,
      tubularSegments: GEOMETRY_CONFIG.primaryTubularSegments,
      radialSegments: GEOMETRY_CONFIG.filamentRadialSegments,
    });
  }

  for (let i = 0; i < anatomy.secondaryFilamentCount; i += 1) {
    const anchor = lobes[i % lobes.length];
    const recess = anatomy.recess.center;
    const bridgeScale = 1.28 + anatomy.membraneShellOffset * 0.65;
    const outwardDir = [
      anchor.center[0] * bridgeScale + randomRange(rng, -0.2, 0.2),
      anchor.center[1] * bridgeScale + randomRange(rng, -0.2, 0.2),
      anchor.center[2] * 1.22 + randomRange(rng, -0.16, 0.22),
    ] as const;

    const p0: [number, number, number] = [
      recess[0] + randomRange(rng, -0.1, 0.1),
      recess[1] + randomRange(rng, -0.1, 0.1),
      recess[2] - 0.12 + randomRange(rng, -0.06, 0.08),
    ];
    const p1: [number, number, number] = [
      anchor.center[0] * 0.92 + randomRange(rng, -0.16, 0.16),
      anchor.center[1] * 0.92 + randomRange(rng, -0.16, 0.16),
      anchor.center[2] + randomRange(rng, 0.04, 0.24),
    ];
    const p2: [number, number, number] = [
      outwardDir[0],
      outwardDir[1],
      outwardDir[2],
    ];

    specs.push({
      id: `secondary-filament-${i}`,
      tier: "secondary",
      controlPoints: [p0, p1, p2],
      radius: GEOMETRY_CONFIG.secondaryFilamentRadius,
      tubularSegments: GEOMETRY_CONFIG.secondaryTubularSegments,
      radialSegments: GEOMETRY_CONFIG.filamentRadialSegments,
    });
  }

  return specs;
}

export function createFilamentGeometry(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
  resolutionScale = 1,
): FilamentGeometryResult {
  const specs = buildFilamentSpecs(anatomy);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const filamentPhases: number[] = [];
  const filamentTiers: number[] = [];

  let vertexOffset = 0;

  for (let s = 0; s < specs.length; s += 1) {
    const spec = specs[s];
    const curve = new THREE.CatmullRomCurve3(
      spec.controlPoints.map((pt) => new THREE.Vector3(pt[0], pt[1], pt[2])),
    );
    const segments = Math.max(
      12,
      Math.round(spec.tubularSegments * Math.min(1, Math.max(0.55, resolutionScale))),
    );
    const tube = new THREE.TubeGeometry(
      curve,
      segments,
      spec.radius,
      spec.radialSegments,
      false,
    );

    const posAttr = tube.getAttribute("position");
    const normAttr = tube.getAttribute("normal");
    const uvAttr = tube.getAttribute("uv");
    const indexAttr = tube.getIndex();
    const tierValue = spec.tier === "primary" ? 1 : 0;
    const phaseOffset = s / Math.max(1, specs.length);

    for (let v = 0; v < posAttr.count; v += 1) {
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      normals.push(normAttr.getX(v), normAttr.getY(v), normAttr.getZ(v));
      uvs.push(uvAttr.getX(v), uvAttr.getY(v));
      filamentPhases.push(phaseOffset);
      filamentTiers.push(tierValue);
    }

    if (indexAttr) {
      for (let i = 0; i < indexAttr.count; i += 1) {
        indices.push(indexAttr.getX(i) + vertexOffset);
      }
    }

    vertexOffset += posAttr.count;
    tube.dispose();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute(
    "aFilamentPhase",
    new THREE.Float32BufferAttribute(filamentPhases, 1),
  );
  geometry.setAttribute(
    "aFilamentTier",
    new THREE.Float32BufferAttribute(filamentTiers, 1),
  );
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return {
    geometry,
    curveCount: specs.length,
  };
}

export function createFilamentBuffers(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
  resolutionScale = 1,
): TransferableGeometryBuffers {
  const { geometry } = createFilamentGeometry(anatomy, resolutionScale);
  const buffers = extractTransferableBuffers(geometry);
  geometry.dispose();
  return buffers;
}
