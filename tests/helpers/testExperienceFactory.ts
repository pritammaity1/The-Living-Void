import { ExperienceController } from "../../src/features/experience/controller/ExperienceController";
import { InteractionController } from "../../src/features/interaction/InteractionController";
import { useExperienceStore } from "../../src/state/experienceStore";
import { usePerformanceStore } from "../../src/state/performanceStore";
import { useSettingsStore } from "../../src/state/settingsStore";

export function resetAllExperienceStores(): void {
  useExperienceStore.getState().resetExperienceState();
  useSettingsStore.setState({
    soundEnabled: false,
    qualityPreference: "auto",
    reducedMotionOverride: null,
  });
  usePerformanceStore.setState({
    activeTier: "medium",
    capabilities: null,
    gpuCompute: null,
    simulationBackend: "cpu",
    averageFps: 60,
    isWebGLAvailable: true,
    notice: null,
  });
}

export function createTestExperienceSuite() {
  resetAllExperienceStores();
  const experienceController = new ExperienceController();
  const interactionController = new InteractionController();

  return {
    experienceController,
    interactionController,
    dispose: () => {
      experienceController.dispose();
      interactionController.detach();
    },
  };
}
