import * as THREE from "three";

import type { ParticleCategory } from "../../types/particle.types";
import { createSeededRandom } from "../../utils/math/seededRandom";
import {
  allocateParticleCounts,
  PARTICLE_SIMULATION_CONFIG,
} from "../void/config/particleConfig";
import { sampleParticleHomePosition } from "./createParticleDistribution";
import type { ParticleCategoryRange, ParticleDataBundle } from "./particleTypes";

const CATEGORY_INDEX: Record<ParticleCategory, number> = {
  core: 0,
  membrane: 1,
  orbit: 2,
  interaction: 3,
};

const CATEGORY_ORDER: readonly ParticleCategory[] = [
  "core",
  "membrane",
  "orbit",
  "interaction",
];

/**
 * Computes the smallest power-of-two square texture dimension capable of holding `count` particles.
 */
export function computeSimulationTextureSize(count: number): number {
  const safeCount = Math.max(1, count);
  let size = 16;
  while (size * size < safeCount && size < 512) {
    size *= 2;
  }
  return size;
}

/**
 * Generates deterministic particle buffers partitioned by anatomical family.
 */
export function createParticleData(
  totalCount = PARTICLE_SIMULATION_CONFIG.totalCount,
  seed = PARTICLE_SIMULATION_CONFIG.seed,
): ParticleDataBundle {
  const counts = allocateParticleCounts(totalCount);
  const actualCount =
    counts.core + counts.membrane + counts.orbit + counts.interaction;
  const textureSize = computeSimulationTextureSize(actualCount);
  const rng = createSeededRandom(seed);

  const positions = new Float32Array(actualCount * 3);
  const velocities = new Float32Array(actualCount * 3);
  const homes = new Float32Array(actualCount * 3);
  const seeds = new Float32Array(actualCount);
  const categories = new Float32Array(actualCount);
  const simUvs = new Float32Array(actualCount * 2);

  const ranges = {} as Record<ParticleCategory, ParticleCategoryRange>;
  let cursor = 0;

  for (const category of CATEGORY_ORDER) {
    const familyCount = counts[category];
    const start = cursor;
    const categoryId = CATEGORY_INDEX[category];

    for (let i = 0; i < familyCount; i += 1) {
      const idx = cursor;
      const [hx, hy, hz] = sampleParticleHomePosition(category, rng);

      const p3 = idx * 3;
      positions[p3] = hx;
      positions[p3 + 1] = hy;
      positions[p3 + 2] = hz;

      homes[p3] = hx;
      homes[p3 + 1] = hy;
      homes[p3 + 2] = hz;

      velocities[p3] = 0;
      velocities[p3 + 1] = 0;
      velocities[p3 + 2] = 0;

      seeds[idx] = rng();
      categories[idx] = categoryId;

      const u = ((idx % textureSize) + 0.5) / textureSize;
      const v = (Math.floor(idx / textureSize) + 0.5) / textureSize;
      simUvs[idx * 2] = u;
      simUvs[idx * 2 + 1] = v;

      cursor += 1;
    }

    ranges[category] = {
      category,
      start,
      count: familyCount,
    };
  }

  return {
    positions,
    velocities,
    homes,
    seeds,
    categories,
    simUvs,
    textureSize,
    count: actualCount,
    ranges,
  };
}

export interface SharedParticleAttributes {
  position: THREE.BufferAttribute;
  homePosition: THREE.BufferAttribute;
  seed: THREE.BufferAttribute;
  category: THREE.BufferAttribute;
  simUv: THREE.BufferAttribute;
}

export function createSharedParticleAttributes(
  bundle: ParticleDataBundle,
): SharedParticleAttributes {
  return {
    position: new THREE.BufferAttribute(bundle.positions, 3),
    homePosition: new THREE.BufferAttribute(bundle.homes, 3),
    seed: new THREE.BufferAttribute(bundle.seeds, 1),
    category: new THREE.BufferAttribute(bundle.categories, 1),
    simUv: new THREE.BufferAttribute(bundle.simUvs, 2),
  };
}

export function createCategoryParticleGeometry(
  shared: SharedParticleAttributes,
  bundle: ParticleDataBundle,
  category: ParticleCategory,
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", shared.position);
  geometry.setAttribute("aHomePosition", shared.homePosition);
  geometry.setAttribute("aSeed", shared.seed);
  geometry.setAttribute("aCategory", shared.category);
  geometry.setAttribute("aSimUv", shared.simUv);

  const range = bundle.ranges[category];
  geometry.setDrawRange(range.start, range.count);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 5);
  return geometry;
}
