import { ArrowUpRight } from "lucide-react";

import { useAnimeScope } from "../../../animation/hooks/useAnimeScope";
import { useScrollReveal } from "../../../animation/hooks/useScrollReveal";
import { runStillnessTimeline } from "../../../animation/timelines/stillnessTimeline";
import { PrimaryButton } from "../../../components/ui/PrimaryButton";
import { SceneLabel } from "../../../components/ui/SceneLabel";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useExperienceStore } from "../../../state/experienceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import { EXPERIENCE_CONTENT } from "../config/contentConfig";
import { SCENE_DOM_IDS } from "../config/sceneConfig";

export interface StillnessSectionProps {
  onRestart?: () => void;
}

export function StillnessSection({ onRestart }: StillnessSectionProps) {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>(0.2);
  const triggerRestart = useExperienceStore((state) => state.triggerRestart);
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const scopeRef = useAnimeScope<HTMLElement>(
    (_, root) => {
      if (isRevealed) {
        runStillnessTimeline(root, reducedMotion);
      }
    },
    [isRevealed, reducedMotion],
  );

  const handleRestart = () => {
    if (onRestart) {
      onRestart();
      return;
    }
    triggerRestart();
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  };

  const copy = EXPERIENCE_CONTENT.stillness;

  return (
    <section
      id={SCENE_DOM_IDS.stillness}
      ref={(node) => {
        ref.current = node;
        scopeRef.current = node;
      }}
      className="experience-section experience-section--stillness"
      aria-labelledby="scene-stillness-heading"
    >
      <div className="experience-section__content">
        <SceneLabel
          sceneNumber={copy.sceneNumber}
          title={copy.title}
          status={copy.fieldStatus}
        />

        <h2
          id="scene-stillness-heading"
          className="experience-section__title"
        >
          <span className="block">{copy.headlineLineOne}</span>
          <span className="block">{copy.headlineLineTwo}</span>
        </h2>

        <p className="experience-section__description">{copy.body}</p>

        <div
          className="experience-section__controls"
          data-ui-interactive="true"
        >
          <PrimaryButton
            icon={ArrowUpRight}
            variant="outline"
            onClick={handleRestart}
          >
            {copy.restartLabel}
          </PrimaryButton>
        </div>
      </div>
    </section>
  );
}
