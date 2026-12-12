import { describe, expect, it } from "vitest";

import { QualityManager } from "../../../src/lib/performance/qualityManager";
import { useExperienceStore } from "../../../src/state/experienceStore";
import { createTestExperienceSuite } from "../../helpers/testExperienceFactory";

describe("Scene Transitions & Adaptive Quality Integration", () => {
  it("restarts the experience cleanly without resetting WebGL readiness", () => {
    const suite = createTestExperienceSuite();
    const store = useExperienceStore.getState();

    store.setStatus("ready");
    store.setActiveScene("convergence", 4);
    store.setConvergenceMode("spiral");

    suite.experienceController.restart(true);

    const after = useExperienceStore.getState();
    expect(after.activeSceneId).toBe("awakening");
    expect(after.activeSceneIndex).toBe(0);
    expect(after.convergenceMode).toBe("organic");
    expect(after.status).toBe("ready");
    expect(after.restartCount).toBe(1);

    suite.dispose();
  });

  it("enforces hysteresis in QualityManager so isolated slow frames do not oscillate tiers", () => {
    const manager = new QualityManager("high");
    manager.configure({
      preference: "auto",
      recommendedTier: "high",
    });

    // Single slow frame should never downgrade
    manager.recordFrame(55);
    expect(manager.evaluate(1000).changed).toBe(false);

    // Sustained slow frames degrade one tier after sample window
    for (let i = 0; i < 40; i += 1) {
      manager.recordFrame(34);
    }
    const degraded = manager.evaluate(6000);
    expect(degraded.changed).toBe(true);
    expect(degraded.tier).toBe("medium");

    // Cooldown prevents immediate re-adaptation
    for (let i = 0; i < 40; i += 1) {
      manager.recordFrame(12);
    }
    expect(manager.evaluate(7500).changed).toBe(false);
  });
});
