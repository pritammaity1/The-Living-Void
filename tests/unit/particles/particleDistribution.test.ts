import { describe, expect, it } from "vitest";

import {
  computeSimulationTextureSize,
  createParticleData,
} from "../../../src/features/particles/createParticleData";

describe("createParticleData", () => {
  it("partitions particles deterministically across all four anatomical families", () => {
    const bundleA = createParticleData(1200, 4242);
    const bundleB = createParticleData(1200, 4242);

    expect(bundleA.count).toBe(1200);
    expect(bundleA.positions.length).toBe(1200 * 3);
    expect(bundleA.homes.length).toBe(1200 * 3);
    expect(bundleA.positions[0]).toBe(bundleB.positions[0]);

    const totalRangeCount =
      bundleA.ranges.core.count +
      bundleA.ranges.membrane.count +
      bundleA.ranges.orbit.count +
      bundleA.ranges.interaction.count;
    expect(totalRangeCount).toBe(bundleA.count);

    for (let i = 0; i < bundleA.positions.length; i += 1) {
      expect(Number.isFinite(bundleA.positions[i])).toBe(true);
    }
  });

  it("computes power-of-two simulation texture dimensions", () => {
    expect(computeSimulationTextureSize(200)).toBe(16);
    expect(computeSimulationTextureSize(1024)).toBe(32);
    expect(computeSimulationTextureSize(4200)).toBe(128);
  });
});
