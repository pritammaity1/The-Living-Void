import { useAnimeScope } from "../../../animation/hooks/useAnimeScope";
import { useScrollReveal } from "../../../animation/hooks/useScrollReveal";
import { runDiscoveryTimeline } from "../../../animation/timelines/discoveryTimeline";
import { InteractionHint } from "../../../components/ui/InteractionHint";
import { SceneLabel } from "../../../components/ui/SceneLabel";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useSettingsStore } from "../../../state/settingsStore";
import { EXPERIENCE_CONTENT } from "../config/contentConfig";
import { SCENE_DOM_IDS } from "../config/sceneConfig";

export function DiscoverySection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>(0.2);
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const scopeRef = useAnimeScope<HTMLElement>(
    (_, root) => {
      if (isRevealed) {
        runDiscoveryTimeline(root, reducedMotion);
      }
    },
    [isRevealed, reducedMotion],
  );

  const copy = EXPERIENCE_CONTENT.discovery;

  return (
    <section
      id={SCENE_DOM_IDS.discovery}
      ref={(node) => {
        ref.current = node;
        scopeRef.current = node;
      }}
      className="experience-section experience-section--discovery"
      aria-labelledby="scene-discovery-heading"
    >
      <div className="experience-section__content">
        <SceneLabel
          sceneNumber={copy.sceneNumber}
          title={copy.title}
          status={copy.fieldStatus}
        />

        <h2
          id="scene-discovery-heading"
          className="experience-section__title"
        >
          {copy.headline}
        </h2>

        <p className="experience-section__description">{copy.body}</p>

        <div className="experience-section__controls">
          <InteractionHint type={copy.hintType} message={copy.hintMessage} />
        </div>
      </div>
    </section>
  );
}
