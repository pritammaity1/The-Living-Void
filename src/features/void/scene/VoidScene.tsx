import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { QUALITY_PROFILES } from "../../../lib/performance/performanceConfig";
import { useExperienceStore } from "../../../state/experienceStore";
import { usePerformanceStore } from "../../../state/performanceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import type { SceneId } from "../../../types/experience.types";
import { Environment } from "./Environment";
import { LightingRig } from "./LightingRig";
import { SceneComposition } from "./SceneComposition";
import { VoidPostProcessing } from "./VoidPostProcessing";

const ENERGY_BY_SCENE: Record<SceneId, { energy: number; disturbance: number }> = {
  awakening: { energy: 0.34, disturbance: 0.04 },
  discovery: { energy: 0.56, disturbance: 0.14 },
  core: { energy: 0.74, disturbance: 0.18 },
  disturbance: { energy: 0.92, disturbance: 0.85 },
  convergence: { energy: 0.68, disturbance: 0.24 },
  stillness: { energy: 0.26, disturbance: 0.02 },
};

export function VoidScene() {
  const activeSceneId = useExperienceStore((state) => state.activeSceneId);
  const activeTier = usePerformanceStore((state) => state.activeTier);
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();

  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;
  const levels = ENERGY_BY_SCENE[activeSceneId] ?? ENERGY_BY_SCENE.awakening;
  const enablePost =
    QUALITY_PROFILES[activeTier].enablePostEffects && !reducedMotion;

  return (
    <>
      <LightingRig
        energyLevel={levels.energy}
        disturbanceLevel={levels.disturbance}
      />
      <Environment
        tier={activeTier}
        energyLevel={levels.energy}
        disturbanceLevel={levels.disturbance}
        reducedMotion={reducedMotion}
      />
      <SceneComposition />
      {enablePost && (
        <VoidPostProcessing
          tier={activeTier}
          disturbanceLevel={levels.disturbance}
        />
      )}
    </>
  );
}
