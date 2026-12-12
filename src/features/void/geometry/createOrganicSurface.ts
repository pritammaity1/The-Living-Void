import type { OrganismAnatomyConfig } from "../../../types/organism.types";
import type { TransferableGeometryBuffers } from "../../../types/worker.types";
import {
  evaluateFieldGradientNormal,
  evaluateOrganismField,
} from "./createImplicitField";

// 6 tetrahedra decomposing a unit cube [0..7]
const TETRA_CORNERS: readonly (readonly [number, number, number, number])[] = [
  [0, 5, 1, 6],
  [0, 1, 2, 6],
  [0, 2, 3, 6],
  [0, 3, 7, 6],
  [0, 7, 4, 6],
  [0, 4, 5, 6],
];

const CUBE_OFFSETS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];

function interpolateIsoPoint(
  p1: readonly [number, number, number],
  p2: readonly [number, number, number],
  v1: number,
  v2: number,
): [number, number, number] {
  const denom = v2 - v1;
  const t = Math.abs(denom) > 1e-7 ? Math.min(1, Math.max(0, -v1 / denom)) : 0.5;
  return [
    p1[0] + (p2[0] - p1[0]) * t,
    p1[1] + (p2[1] - p1[1]) * t,
    p1[2] + (p2[2] - p1[2]) * t,
  ];
}

function appendOrientedTriangle(
  positions: number[],
  normals: number[],
  uvs: number[],
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  anatomy: OrganismAnatomyConfig,
  shellOffset: number,
): void {
  const n0 = evaluateFieldGradientNormal(p0[0], p0[1], p0[2], anatomy, shellOffset);
  const n1 = evaluateFieldGradientNormal(p1[0], p1[1], p1[2], anatomy, shellOffset);
  const n2 = evaluateFieldGradientNormal(p2[0], p2[1], p2[2], anatomy, shellOffset);

  // Ensure winding matches outward field gradient normal
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p2[0] - p0[0];
  const vy = p2[1] - p0[1];
  const vz = p2[2] - p0[2];
  const fx = uy * vz - uz * vy;
  const fy = uz * vx - ux * vz;
  const fz = ux * vy - uy * vx;

  const avgNx = n0[0] + n1[0] + n2[0];
  const avgNy = n0[1] + n1[1] + n2[1];
  const avgNz = n0[2] + n1[2] + n2[2];
  const dot = fx * avgNx + fy * avgNy + fz * avgNz;

  const verts = dot >= 0 ? [p0, p1, p2] : [p0, p2, p1];
  const norms = dot >= 0 ? [n0, n1, n2] : [n0, n2, n1];

  for (let i = 0; i < 3; i += 1) {
    const pt = verts[i];
    const nm = norms[i];
    positions.push(pt[0], pt[1], pt[2]);
    normals.push(nm[0], nm[1], nm[2]);
    const u = Math.atan2(pt[2], pt[0]) / (Math.PI * 2) + 0.5;
    const v = pt[1] / (anatomy.boundsHalfExtent * 2) + 0.5;
    uvs.push(u, v);
  }
}

/**
 * Extracts a smooth, watertight triangle surface from the organism implicit field
 * via deterministic Marching Tetrahedra.
 */
export function createOrganicSurfaceBuffers(
  anatomy: OrganismAnatomyConfig,
  options: {
    resolution: number;
    shellOffset?: number;
  },
): TransferableGeometryBuffers {
  const resolution = Math.max(8, Math.round(options.resolution));
  const shellOffset = options.shellOffset ?? 0;
  const extent = anatomy.boundsHalfExtent;
  const step = (extent * 2) / resolution;
  const stride = resolution + 1;
  const sliceStride = stride * stride;

  const fieldGrid = new Float32Array(stride * stride * stride);

  for (let iz = 0; iz <= resolution; iz += 1) {
    const z = -extent + iz * step;
    for (let iy = 0; iy <= resolution; iy += 1) {
      const y = -extent + iy * step;
      const rowOffset = iz * sliceStride + iy * stride;
      for (let ix = 0; ix <= resolution; ix += 1) {
        const x = -extent + ix * step;
        fieldGrid[rowOffset + ix] = evaluateOrganismField(
          x,
          y,
          z,
          anatomy,
          shellOffset,
        );
      }
    }
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const cornerPositions: [number, number, number][] = Array.from(
    { length: 8 },
    () => [0, 0, 0],
  );
  const cornerValues = new Float32Array(8);

  for (let iz = 0; iz < resolution; iz += 1) {
    const z0 = -extent + iz * step;
    for (let iy = 0; iy < resolution; iy += 1) {
      const y0 = -extent + iy * step;
      for (let ix = 0; ix < resolution; ix += 1) {
        const x0 = -extent + ix * step;

        let allNegative = true;
        let allPositive = true;

        for (let c = 0; c < 8; c += 1) {
          const [ox, oy, oz] = CUBE_OFFSETS[c];
          const val =
            fieldGrid[(iz + oz) * sliceStride + (iy + oy) * stride + (ix + ox)];
          cornerValues[c] = val;
          if (val >= 0) allNegative = false;
          if (val < 0) allPositive = false;
          cornerPositions[c][0] = x0 + ox * step;
          cornerPositions[c][1] = y0 + oy * step;
          cornerPositions[c][2] = z0 + oz * step;
        }

        if (allNegative || allPositive) {
          continue;
        }

        for (let t = 0; t < TETRA_CORNERS.length; t += 1) {
          const tet = TETRA_CORNERS[t];
          const inside: number[] = [];
          const outside: number[] = [];

          for (let k = 0; k < 4; k += 1) {
            const idx = tet[k];
            if (cornerValues[idx] < 0) {
              inside.push(idx);
            } else {
              outside.push(idx);
            }
          }

          if (inside.length === 0 || inside.length === 4) {
            continue;
          }

          if (inside.length === 1 && outside.length === 3) {
            const i0 = inside[0];
            const p0 = interpolateIsoPoint(
              cornerPositions[i0],
              cornerPositions[outside[0]],
              cornerValues[i0],
              cornerValues[outside[0]],
            );
            const p1 = interpolateIsoPoint(
              cornerPositions[i0],
              cornerPositions[outside[1]],
              cornerValues[i0],
              cornerValues[outside[1]],
            );
            const p2 = interpolateIsoPoint(
              cornerPositions[i0],
              cornerPositions[outside[2]],
              cornerValues[i0],
              cornerValues[outside[2]],
            );
            appendOrientedTriangle(
              positions,
              normals,
              uvs,
              p0,
              p1,
              p2,
              anatomy,
              shellOffset,
            );
          } else if (inside.length === 3 && outside.length === 1) {
            const o0 = outside[0];
            const p0 = interpolateIsoPoint(
              cornerPositions[inside[0]],
              cornerPositions[o0],
              cornerValues[inside[0]],
              cornerValues[o0],
            );
            const p1 = interpolateIsoPoint(
              cornerPositions[inside[1]],
              cornerPositions[o0],
              cornerValues[inside[1]],
              cornerValues[o0],
            );
            const p2 = interpolateIsoPoint(
              cornerPositions[inside[2]],
              cornerPositions[o0],
              cornerValues[inside[2]],
              cornerValues[o0],
            );
            appendOrientedTriangle(
              positions,
              normals,
              uvs,
              p0,
              p1,
              p2,
              anatomy,
              shellOffset,
            );
          } else if (inside.length === 2 && outside.length === 2) {
            const i0 = inside[0];
            const i1 = inside[1];
            const o0 = outside[0];
            const o1 = outside[1];

            const p00 = interpolateIsoPoint(
              cornerPositions[i0],
              cornerPositions[o0],
              cornerValues[i0],
              cornerValues[o0],
            );
            const p01 = interpolateIsoPoint(
              cornerPositions[i0],
              cornerPositions[o1],
              cornerValues[i0],
              cornerValues[o1],
            );
            const p10 = interpolateIsoPoint(
              cornerPositions[i1],
              cornerPositions[o0],
              cornerValues[i1],
              cornerValues[o0],
            );
            const p11 = interpolateIsoPoint(
              cornerPositions[i1],
              cornerPositions[o1],
              cornerValues[i1],
              cornerValues[o1],
            );

            appendOrientedTriangle(
              positions,
              normals,
              uvs,
              p00,
              p01,
              p11,
              anatomy,
              shellOffset,
            );
            appendOrientedTriangle(
              positions,
              normals,
              uvs,
              p00,
              p11,
              p10,
              anatomy,
              shellOffset,
            );
          }
        }
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
  };
}
