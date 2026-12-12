import { describe, expect, it } from "vitest";

import { SceneStateController } from "../../../src/features/experience/controller/SceneStateController";

describe("SceneStateController", () => {
  it("maps normalized scroll progress across all six narrative scenes", () => {
    const controller = new SceneStateController();

    expect(controller.resolveFromProgress(0.0).activeSceneId).toBe("awakening");
    expect(controller.resolveFromProgress(0.22).activeSceneId).toBe("discovery");
    expect(controller.resolveFromProgress(0.42).activeSceneId).toBe("core");
    expect(controller.resolveFromProgress(0.6).activeSceneId).toBe("disturbance");
    expect(controller.resolveFromProgress(0.78).activeSceneId).toBe("convergence");
    expect(controller.resolveFromProgress(0.95).activeSceneId).toBe("stillness");
    expect(controller.resolveFromProgress(1.0).activeSceneIndex).toBe(5);
  });

  it("tracks forward and reverse scroll direction and clamps out-of-range inputs", () => {
    const controller = new SceneStateController();

    const forward = controller.resolveFromProgress(0.45, 0.016);
    expect(forward.direction).toBe(1);
    expect(forward.scrollVelocity).toBeGreaterThan(0);

    const reverse = controller.resolveFromProgress(0.2, 0.016);
    expect(reverse.direction).toBe(-1);
    expect(reverse.scrollVelocity).toBeLessThan(0);

    const clampedLow = controller.resolveFromProgress(-0.5);
    expect(clampedLow.normalizedScroll).toBe(0);
    expect(clampedLow.activeSceneId).toBe("awakening");

    const clampedHigh = controller.resolveFromProgress(2.5);
    expect(clampedHigh.normalizedScroll).toBe(1);
    expect(clampedHigh.activeSceneId).toBe("stillness");
  });
});
