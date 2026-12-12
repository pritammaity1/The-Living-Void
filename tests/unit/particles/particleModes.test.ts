import { describe, expect, it } from "vitest";

import {
  getParticleModeTarget,
  interpolateParticleModeTarget,
} from "../../../src/features/particles/particleModes";

describe("particleModes", () => {
  it("provides distinct configurations for organic, energy, fracture, and spiral modes", () => {
    const organic = getParticleModeTarget("organic");
    const energy = getParticleModeTarget("energy");
    const fracture = getParticleModeTarget("fracture");
    const spiral = getParticleModeTarget("spiral");

    expect(fracture.radialExpansion).toBeGreaterThan(organic.radialExpansion);
    expect(fracture.cohesion).toBeLessThan(organic.cohesion);
    expect(spiral.swirlStrength).toBeGreaterThan(energy.swirlStrength);
    expect(energy.energyGain).toBeGreaterThan(organic.energyGain);
  });

  it("interpolates smoothly between mode targets", () => {
    const from = getParticleModeTarget("organic");
    const to = getParticleModeTarget("fracture");
    const mid = interpolateParticleModeTarget(from, to, 0.5);

    expect(mid.radialExpansion).toBeCloseTo(
      (from.radialExpansion + to.radialExpansion) / 2,
      5,
    );
    expect(mid.turbulence).toBeCloseTo(
      (from.turbulence + to.turbulence) / 2,
      5,
    );
  });
});
