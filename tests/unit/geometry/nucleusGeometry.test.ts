import { describe, expect, it } from "vitest";

import { DEFAULT_ORGANISM_ANATOMY } from "../../../src/features/void/config/organismConfig";
import {
  createNucleusBuffers,
  createNucleusGeometry,
} from "../../../src/features/void/geometry/createNucleusGeometry";
import {
  computeGeometryMetrics,
  validateGeometryBuffers,
} from "../../../src/features/void/geometry/geometryUtils";

describe("createNucleusGeometry", () => {
  it("generates deterministic, watertight, finite geometry buffers for a fixed seed", () => {
    const buffersA = createNucleusBuffers(DEFAULT_ORGANISM_ANATOMY, 0.7);
    const buffersB = createNucleusBuffers(DEFAULT_ORGANISM_ANATOMY, 0.7);

    expect(validateGeometryBuffers(buffersA)).toBe(true);
    expect(buffersA.positions.length).toBe(buffersB.positions.length);
    expect(buffersA.positions[0]).toBe(buffersB.positions[0]);
    expect(buffersA.normals[0]).toBe(buffersB.normals[0]);

    const metrics = computeGeometryMetrics(buffersA);
    expect(metrics.isValid).toBe(true);
    expect(metrics.vertexCount).toBeGreaterThan(100);
    expect(metrics.triangleCount).toBeGreaterThan(30);
    expect(metrics.boundingRadius).toBeGreaterThan(0.4);
    expect(metrics.boundingRadius).toBeLessThan(1.6);
  });

  it("builds a Three.js BufferGeometry with valid bounding sphere", () => {
    const geometry = createNucleusGeometry(DEFAULT_ORGANISM_ANATOMY, 0.65);

    expect(geometry.getAttribute("position").count).toBeGreaterThan(100);
    expect(geometry.getAttribute("normal").count).toBeGreaterThan(100);
    expect(geometry.boundingSphere).not.toBeNull();
    expect(Number.isFinite(geometry.boundingSphere?.radius)).toBe(true);

    geometry.dispose();
  });
});
