import { describe, expect, it } from "vitest";

import { INTERACTION_LIMITS } from "../../../src/features/interaction/interactionConfig";
import { ShockwaveManager } from "../../../src/features/interaction/ShockwaveManager";

describe("ShockwaveManager", () => {
  it("caps active shockwaves and expires completed waves cleanly", () => {
    const manager = new ShockwaveManager();

    for (let i = 0; i < 6; i += 1) {
      manager.trigger([i * 0.2, 0, 0], 1, 100 + i * 10);
    }

    expect(manager.getActiveEvents().length).toBe(
      INTERACTION_LIMITS.maxShockwaves,
    );

    manager.update(100 + 50 + INTERACTION_LIMITS.shockwaveDurationMs * 0.5);
    const mid = manager.getPrimarySummary();
    expect(mid.activeCount).toBe(INTERACTION_LIMITS.maxShockwaves);
    expect(mid.progress).toBeGreaterThan(0);
    expect(mid.progress).toBeLessThan(1);

    manager.update(200 + INTERACTION_LIMITS.shockwaveDurationMs + 50);
    expect(manager.getActiveEvents().length).toBe(0);
    expect(manager.getPrimarySummary().strength).toBe(0);
  });
});
