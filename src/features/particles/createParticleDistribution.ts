import type { ParticleCategory } from "../../types/particle.types";
import {
  randomInSphere,
  randomOnSphere,
  randomRange,
  type SeededRandomFn,
} from "../../utils/math/seededRandom";
import { DEFAULT_ORGANISM_ANATOMY } from "../void/config/organismConfig";

export function sampleParticleHomePosition(
  category: ParticleCategory,
  rng: SeededRandomFn,
): [number, number, number] {
  const lobes = DEFAULT_ORGANISM_ANATOMY.lobes;
  const anchor = lobes[Math.floor(rng() * lobes.length)];

  switch (category) {
    case "core": {
      const offset = randomInSphere(rng, anchor.radius * 0.78);
      return [
        anchor.center[0] + offset[0],
        anchor.center[1] + offset[1],
        anchor.center[2] + offset[2],
      ];
    }

    case "membrane": {
      const shell = randomOnSphere(
        rng,
        anchor.radius * randomRange(rng, 1.02, 1.24),
      );
      return [
        anchor.center[0] + shell[0],
        anchor.center[1] + shell[1],
        anchor.center[2] + shell[2],
      ];
    }

    case "orbit": {
      // Sweeping organic ribbon streams framing the organism rather than uniform full-screen scatter
      const angle = randomRange(rng, 0, Math.PI * 2);
      const radius = randomRange(rng, 1.08, 2.35);
      const streamSpread = (rng() - 0.5) * 0.28;
      const tilt = Math.sin(angle * 2.0 + 0.6) * 0.46 + (rng() - 0.5) * 0.34;
      return [
        Math.cos(angle) * (radius + streamSpread),
        tilt + Math.cos(angle) * 0.28,
        Math.sin(angle) * (radius * 0.86) + streamSpread,
      ];
    }

    case "interaction": {
      const halo = randomOnSphere(rng, randomRange(rng, 0.92, 1.75));
      return [halo[0] * 1.15, halo[1] * 0.95, halo[2] * 0.85 + 0.08];
    }
  }
}
