import { Zap } from "lucide-react";

import { useAnimeScope } from "../../../animation/hooks/useAnimeScope";
import { useScrollReveal } from "../../../animation/hooks/useScrollReveal";
import { runDisturbanceTimeline } from "../../../animation/timelines/disturbanceTimeline";
import { InteractionHint } from "../../../components/ui/InteractionHint";
import { PrimaryButton } from "../../../components/ui/PrimaryButton";
import { SceneLabel } from "../../../components/ui/SceneLabel";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useExperienceStore } from "../../../state/experienceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import { EXPERIENCE_CONTENT } from "../config/contentConfig";
import { SCENE_DOM_IDS } from "../config/sceneConfig";

export function DisturbanceSection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>(0.2);
  const pulseCount = useExperienceStore(
    (state) => state.disturbancePulseCount,
  );
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const scopeRef = useAnimeScope<HTMLElement>(
    (_, root) => {
      if (isRevealed) {
        runDisturbanceTimeline(root, reducedMotion);
      }
    },
    [isRevealed, reducedMotion],
  );

  const copy = EXPERIENCE_CONTENT.disturbance;

  const handleEmitShockwave = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("void:pulse", { detail: { strength: 1.15 } }),
      );
    }
  };

  return (
    <section
      id={SCENE_DOM_IDS.disturbance}
      ref={(node) => {
        ref.current = node;
        scopeRef.current = node;
      }}
      className="experience-section experience-section--disturbance"
      aria-labelledby="scene-disturbance-heading"
    >
      <div className="experience-section__content">
        <SceneLabel
          sceneNumber={copy.sceneNumber}
          title={copy.title}
          status={copy.fieldStatus}
        />

        <h2
          id="scene-disturbance-heading"
          className="experience-section__title"
        >
          {copy.headline}
        </h2>

        <p className="experience-section__description">{copy.body}</p>

        <div
          className="experience-section__controls"
          data-ui-interactive="true"
        >
          <PrimaryButton
            size="sm"
            variant="outline"
            icon={Zap}
            iconPosition="start"
            onClick={handleEmitShockwave}
          >
            EMIT SHOCKWAVE
          </PrimaryButton>

          <InteractionHint type={copy.hintType} message={copy.hintMessage} />

          <span className="disturbance-telemetry" aria-live="polite">
            <span className="disturbance-telemetry__label">PULSES</span>
            <span className="disturbance-telemetry__value">
              {String(pulseCount).padStart(2, "0")}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
