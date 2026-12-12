import type { OrganismAnatomyConfig } from "../../../types/organism.types";
import { clamp } from "../../../utils/math/interpolation";

/**
 * Polynomial smooth minimum for continuous organic lobe blending.
 */
export function smoothUnion(d1: number, d2: number, k: number): number {
  if (k <= 1e-6) {
    return Math.min(d1, d2);
  }
  const h = clamp(0.5 + (0.5 * (d2 - d1)) / k, 0, 1);
  return d2 * (1 - h) + d1 * h - k * h * (1 - h);
}

/**
 * Smooth subtraction carving an organic cavity without hard mechanical seams.
 */
export function smoothSubtraction(
  subtractSdf: number,
  baseSdf: number,
  k: number,
): number {
  if (k <= 1e-6) {
    return Math.max(baseSdf, -subtractSdf);
  }
  const h = clamp(0.5 - (0.5 * (baseSdf + subtractSdf)) / k, 0, 1);
  return baseSdf * (1 - h) - subtractSdf * h + k * h * (1 - h);
}

/**
 * Deterministic low-frequency trigonometric field perturbation (no lattice artifacts).
 */
function deterministicOrganicRipple(
  x: number,
  y: number,
  z: number,
  seed: number,
): number {
  const phase = (seed % 997) * 0.013;
  const waveA =
    Math.sin(x * 3.4 + y * 2.5 + phase) *
    Math.cos(z * 3.1 - y * 1.9 + phase * 0.7);
  const waveB =
    Math.sin(y * 5.2 - z * 3.8 + phase * 1.3) *
    Math.cos(x * 4.3 + z * 2.7);
  return waveA * 0.058 + waveB * 0.03;
}

/**
 * Evaluates the signed distance field of the Asymmetrical Bio-Digital Nucleus.
 * Negative values are inside the organism; positive values are outside.
 */
export function evaluateOrganismField(
  x: number,
  y: number,
  z: number,
  anatomy: OrganismAnatomyConfig,
  shellOffset = 0,
): number {
  let distance = Infinity;

  for (let i = 0; i < anatomy.lobes.length; i += 1) {
    const lobe = anatomy.lobes[i];
    const dx = x - lobe.center[0];
    const dy = (y - lobe.center[1]) * (lobe.id === "primary-lobe-a" ? 0.86 : 1.0);
    const dz = (z - lobe.center[2]) * (lobe.role === "rear" ? 1.12 : 1.0);
    const sphereDist =
      Math.sqrt(dx * dx + dy * dy + dz * dz) - lobe.radius * lobe.weight;

    if (i === 0) {
      distance = sphereDist;
    } else {
      distance = smoothUnion(distance, sphereDist, lobe.blendSmoothness);
    }
  }

  // Organic folds and asymmetry
  distance += deterministicOrganicRipple(x, y, z, anatomy.seed);

  // Subtle central recessed cavity on the front-facing region
  const rx = (x - anatomy.recess.center[0]) * 1.15;
  const ry = (y - anatomy.recess.center[1]) * 0.95;
  const rz = z - anatomy.recess.center[2];
  const recessDist =
    Math.sqrt(rx * rx + ry * ry + rz * rz) - anatomy.recess.radius;

  // Attenuate recess subtraction on the outer membrane so it gently follows the cavity
  const recessWeight = shellOffset > 0 ? 0.55 : 1.0;
  distance = smoothSubtraction(
    recessDist + (1 - recessWeight) * 0.12,
    distance,
    anatomy.recess.softness,
  );

  return distance - shellOffset - anatomy.isoLevel;
}

/**
 * Computes normalized outward surface normal via central finite differences.
 */
export function evaluateFieldGradientNormal(
  x: number,
  y: number,
  z: number,
  anatomy: OrganismAnatomyConfig,
  shellOffset = 0,
  epsilon = 0.008,
): [number, number, number] {
  const gx =
    evaluateOrganismField(x + epsilon, y, z, anatomy, shellOffset) -
    evaluateOrganismField(x - epsilon, y, z, anatomy, shellOffset);
  const gy =
    evaluateOrganismField(x, y + epsilon, z, anatomy, shellOffset) -
    evaluateOrganismField(x, y - epsilon, z, anatomy, shellOffset);
  const gz =
    evaluateOrganismField(x, y, z + epsilon, anatomy, shellOffset) -
    evaluateOrganismField(x, y, z - epsilon, anatomy, shellOffset);

  const length = Math.sqrt(gx * gx + gy * gy + gz * gz);
  if (!Number.isFinite(length) || length <= 1e-8) {
    return [0, 1, 0];
  }
  return [gx / length, gy / length, gz / length];
}
