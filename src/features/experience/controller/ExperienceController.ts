import { AudioController } from "../../../lib/audio/AudioController";
import { useExperienceStore } from "../../../state/experienceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import { SceneStateController } from "./SceneStateController";
import { ScrollProgressController } from "./ScrollProgressController";

/**
 * Coordinates native scroll mapping, active scene state, optional audio,
 * and reload-free experience restart.
 */
export class ExperienceController {
  readonly scrollController = new ScrollProgressController();
  readonly sceneController = new SceneStateController();
  readonly audioController = new AudioController();

  private lastEmitTime = 0;
  private isStarted = false;
  private lastHoveredUi: Element | null = null;

  start(): void {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.lastEmitTime = typeof performance !== "undefined" ? performance.now() : 0;

    this.scrollController.start((progress) => {
      const now = typeof performance !== "undefined" ? performance.now() : 0;
      const dt = Math.max(0.001, (now - this.lastEmitTime) / 1000);
      this.lastEmitTime = now;

      const snapshot = this.sceneController.resolveFromProgress(progress, dt);
      const store = useExperienceStore.getState();

      this.audioController.setMotionEnergy(
        Math.min(1, Math.abs(snapshot.scrollVelocity) * 1.4),
      );

      if (
        store.activeSceneId !== snapshot.activeSceneId ||
        store.activeSceneIndex !== snapshot.activeSceneIndex
      ) {
        store.setActiveScene(
          snapshot.activeSceneId,
          snapshot.activeSceneIndex,
        );
        this.audioController.setSceneIndex(snapshot.activeSceneIndex);
      }
    });

    if (typeof window !== "undefined") {
      window.addEventListener("void:audio-pulse", this.handleAudioPulse);
      window.addEventListener("void:audio-shift", this.handleAudioShift);
      window.addEventListener("void:audio-charge", this.handleAudioCharge);
      window.addEventListener("void:audio-nova", this.handleAudioNova);
      window.addEventListener("pointerover", this.handleUiPointerOver, {
        passive: true,
      });
      window.addEventListener("click", this.handleUiClick, { passive: true });
    }
  }

  private handleUiPointerOver = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    const interactive =
      target?.closest('button, a, [role="button"], input[type="range"]') ?? null;
    if (interactive && interactive !== this.lastHoveredUi) {
      this.lastHoveredUi = interactive;
      this.audioController.triggerUiTick("hover");
    } else if (!interactive) {
      this.lastHoveredUi = null;
    }
  };

  private handleUiClick = (event: MouseEvent): void => {
    const target = event.target as Element | null;
    if (target?.closest('button, a, [role="button"]')) {
      this.audioController.triggerUiTick("select");
    }
  };

  private handleAudioPulse = (event: Event): void => {
    const custom = event as CustomEvent<{ intensity?: number }>;
    this.audioController.triggerInteractionPulse(custom.detail?.intensity ?? 0.65);
  };

  private handleAudioShift = (event: Event): void => {
    const custom = event as CustomEvent<{ pitch?: number }>;
    this.audioController.triggerModeShift(custom.detail?.pitch ?? 1);
  };

  private handleAudioCharge = (event: Event): void => {
    const custom = event as CustomEvent<{ level?: number }>;
    this.audioController.setChargeLevel(custom.detail?.level ?? 0);
    this.audioController.sampleAudioLevels();
  };

  private handleAudioNova = (event: Event): void => {
    const custom = event as CustomEvent<{ strength?: number }>;
    this.audioController.setChargeLevel(0);
    this.audioController.triggerNovaRelease(custom.detail?.strength ?? 1);
  };

  async syncSoundPreference(enabled: boolean): Promise<void> {
    const active = await this.audioController.setEnabled(enabled);
    const settings = useSettingsStore.getState();
    if (settings.soundEnabled !== active) {
      settings.setSoundEnabled(active);
    }
    if (active) {
      const sceneIndex = useExperienceStore.getState().activeSceneIndex;
      this.audioController.setSceneIndex(sceneIndex);
    }
  }

  restart(reducedMotion = false): void {
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    this.sceneController.reset();
    useExperienceStore.getState().triggerRestart();
    this.scrollController.scrollToTop(reducedMotion);
    this.audioController.setSceneIndex(0);
  }

  dispose(): void {
    if (typeof window !== "undefined") {
      window.removeEventListener("void:audio-pulse", this.handleAudioPulse);
      window.removeEventListener("void:audio-shift", this.handleAudioShift);
      window.removeEventListener("void:audio-charge", this.handleAudioCharge);
      window.removeEventListener("void:audio-nova", this.handleAudioNova);
      window.removeEventListener("pointerover", this.handleUiPointerOver);
      window.removeEventListener("click", this.handleUiClick);
    }
    this.scrollController.stop();
    this.audioController.dispose();
    this.isStarted = false;
  }
}
