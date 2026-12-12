import { describe, expect, it } from "vitest";

import { ForceFieldSystem } from "../../../src/features/interaction/ForceFieldSystem";
import { vec3Length } from "../../../src/utils/math/vector";

describe("ForceFieldSystem", () => {
  it("returns zero force outside interaction radius and bounded force inside radius", () => {
    const system = new ForceFieldSystem();
    const params = system.getParametersForScene("disturbance");

    const farForce = system.computeForceAtPoint(
      [10, 10, 10],
      [0, 0, 0],
      [2, 0, 0],
      params,
      1.0,
    );
    expect(farForce).toEqual([0, 0, 0]);

    const nearForce = system.computeForceAtPoint(
      [0.2, 0.1, 0],
      [0, 0, 0],
      [5, -3, 0],
      params,
      1.0,
    );
    const magnitude = vec3Length(nearForce);

    expect(magnitude).toBeGreaterThan(0);
    expect(magnitude).toBeLessThanOrEqual(params.maxStrength + 1e-6);
  });

  it("interpolates parameters smoothly between scenes", () => {
    const system = new ForceFieldSystem();
    const a = system.getParametersForScene("awakening");
    const b = system.getParametersForScene("disturbance");
    const mid = system.interpolateParameters(a, b, 0.5);

    expect(mid.maxStrength).toBeCloseTo((a.maxStrength + b.maxStrength) / 2, 5);
    expect(mid.weights.repulsion).toBeCloseTo(
      (a.weights.repulsion + b.weights.repulsion) / 2,
      5,
    );
  });
});
