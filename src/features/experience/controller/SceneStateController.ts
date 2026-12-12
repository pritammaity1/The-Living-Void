import type { SceneProgressSnapshot } from "../../../types/experience.types";
import { clamp, inverseLerp } from "../../../utils/math/interpolation";
import { SCENE_LIST } from "../config/sceneConfig";

export class SceneStateController {
  private lastProgress = 0;

  resolveFromProgress(
    rawProgress: number,
    deltaSeconds = 0.016,
  ): SceneProgressSnapshot {
    const normalizedScroll = clamp(rawProgress, 0, 1);
    const diff = normalizedScroll - this.lastProgress;
    const direction: 1 | -1 | 0 =
      Math.abs(diff) < 1e-5 ? 0 : diff > 0 ? 1 : -1;
    const scrollVelocity =
      deltaSeconds > 1e-4 ? diff / deltaSeconds : 0;

    this.lastProgress = normalizedScroll;

    let activeScene = SCENE_LIST[0];
    for (let i = 0; i < SCENE_LIST.length; i += 1) {
      const candidate = SCENE_LIST[i];
      const isLast = i === SCENE_LIST.length - 1;
      if (
        normalizedScroll >= candidate.scrollStart &&
        (normalizedScroll < candidate.scrollEnd || isLast)
      ) {
        activeScene = candidate;
        break;
      }
    }

    const sceneLocalProgress = inverseLerp(
      activeScene.scrollStart,
      activeScene.scrollEnd,
      normalizedScroll,
    );

    return {
      activeSceneId: activeScene.id,
      activeSceneIndex: activeScene.index,
      normalizedScroll,
      sceneLocalProgress,
      scrollVelocity,
      direction,
    };
  }

  reset(): void {
    this.lastProgress = 0;
  }
}
