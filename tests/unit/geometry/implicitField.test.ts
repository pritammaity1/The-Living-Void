import { describe, expect, it } from "vitest";

import { DEFAULT_ORGANISM_ANATOMY } from "../../../src/features/void/config/organismConfig";
import {
  evaluateFieldGradientNormal,
  evaluateOrganismField,
  smoothSubtraction,
  smoothUnion,
} from "../../../src/features/void/geometry/createImplicitField";

describe("createImplicitField", () => {
  it("evaluates negative density inside lobes and positive distance in the exterior void", () => {
    const lobeCenter = DEFAULT_ORGANISM_ANATOMY.lobes[0].center;
    const insideValue = evaluateOrganismField(
      lobeCenter[0],
      lobeCenter[1],
      lobeCenter[2],
      DEFAULT_ORGANISM_ANATOMY,
    );
    const outsideValue = evaluateOrganismField(
      3.5,
      3.5,
      3.5,
      DEFAULT_ORGANISM_ANATOMY,
    );

    expect(insideValue).toBeLessThan(0);
    expect(outsideValue).toBeGreaterThan(1);
  });

  it("produces normalized finite outward gradient normals", () => {
    const normal = evaluateFieldGradientNormal(
      0.2,
      0.3,
      0.1,
      DEFAULT_ORGANISM_ANATOMY,
    );
    const length = Math.hypot(normal[0], normal[1], normal[2]);

    expect(Number.isFinite(length)).toBe(true);
    expect(length).toBeCloseTo(1, 4);
  });

  it("smoothly blends unions and subtractions without NaN outputs", () => {
    const u = smoothUnion(0.1, 0.2, 0.3);
    const s = smoothSubtraction(0.05, -0.2, 0.2);

    expect(Number.isFinite(u)).toBe(true);
    expect(u).toBeLessThan(0.1);
    expect(Number.isFinite(s)).toBe(true);
  });
});
