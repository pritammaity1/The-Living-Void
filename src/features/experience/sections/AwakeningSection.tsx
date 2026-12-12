import { useAnimeScope } from "../../../animation/hooks/useAnimeScope";
import { useScrollReveal } from "../../../animation/hooks/useScrollReveal";
import { runAwakeningTimeline } from "../../../animation/timelines/awakeningTimeline";
import { InteractionHint } from "../../../components/ui/InteractionHint";
import { SceneLabel } from "../../../components/ui/SceneLabel";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useExperienceStore } from "../../../state/experienceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import { EXPERIENCE_CONTENT } from "../config/contentConfig";
import { SCENE_DOM_IDS } from "../config/sceneConfig";

export interface AwakeningSectionProps {
  soundEnabled?: boolean;
  onEnableSound?: () => void;
}

export function AwakeningSection({
  soundEnabled = false,
  onEnableSound,
}: AwakeningSectionProps) {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>(0.15);
  const hasInteracted = useExperienceStore((state) => state.hasInteracted);
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const scopeRef = useAnimeScope<HTMLElement>(
    (_, root) => {
      if (isRevealed) {
        runAwakeningTimeline(root, reducedMotion);
      }
    },
    [isRevealed, reducedMotion],
  );

  const copy = EXPERIENCE_CONTENT.awakening;

  return (
    <section
      id={SCENE_DOM_IDS.awakening}
      ref={(node) => {
        ref.current = node;
        scopeRef.current = node;
      }}
      className="experience-section experience-section--awakening"
      aria-labelledby="scene-awakening-heading"
    >
      <div className="experience-section__content">
        <SceneLabel
          sceneNumber={copy.sceneNumber}
          title={copy.title}
          status={copy.fieldStatus}
        />

        <h1
          id="scene-awakening-heading"
          className="experience-section__title"
        >
          {copy.headline}
        </h1>

        <p className="experience-section__description">{copy.tagline}</p>

        <div
          className="experience-section__controls"
          data-dismissed={hasInteracted && soundEnabled ? "true" : "false"}
        >
          {!soundEnabled && onEnableSound && (
            <button
              type="button"
              className="awakening-sound-cta"
              data-ui-interactive="true"
              data-cursor-label="AUDIO ON"
              onClick={() => {
                onEnableSound();
                if (!reducedMotion && typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("void:pulse", { detail: { strength: 0.72 } }),
                  );
                }
              }}
            >
              <svg
                className="awakening-sound-cta__wave"
                viewBox="0 0 28 14"
                width={26}
                height={13}
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M 1 7 Q 5 1, 9 7 T 17 7 T 27 7"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <span>ENTER WITH SOUND</span>
              <span className="awakening-sound-cta__arrow" aria-hidden="true">
                ↗
              </span>
            </button>
          )}

          <InteractionHint type={copy.hintType} message={copy.hintMessage} />
        </div>
      </div>
    </section>
  );
}
