import { useState } from "react";

import { useAnimeScope } from "../../../animation/hooks/useAnimeScope";
import { useScrollReveal } from "../../../animation/hooks/useScrollReveal";
import { runCoreTimeline } from "../../../animation/timelines/coreTimeline";
import { SceneLabel } from "../../../components/ui/SceneLabel";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useExperienceStore } from "../../../state/experienceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import type { CoreLayerId } from "../../../types/experience.types";
import { EXPERIENCE_CONTENT } from "../config/contentConfig";
import { SCENE_DOM_IDS } from "../config/sceneConfig";

const LAYER_BY_CODE: Record<string, { id: CoreLayerId; detail: string; pitch: number }> = {
  "01": {
    id: "membrane",
    detail: "OPTICAL FRESNEL BOUNDARY — TENSION-REACTIVE SHELL",
    pitch: 1.05,
  },
  "02": {
    id: "filaments",
    detail: "24 BIOLUMINESCENT TENDRILS — TRAVELING SYNAPSE PULSE",
    pitch: 1.25,
  },
  "03": {
    id: "particles",
    detail: "MULTI-LAYER GPU FIELD — CURL & ORBITAL DISPERSION",
    pitch: 1.45,
  },
};

export function CoreSection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>(0.2);
  const activeSceneId = useExperienceStore((state) => state.activeSceneId);
  const coreFocusLayer = useExperienceStore((state) => state.coreFocusLayer);
  const setCoreFocusLayer = useExperienceStore(
    (state) => state.setCoreFocusLayer,
  );
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const scopeRef = useAnimeScope<HTMLElement>(
    (_, root) => {
      if (isRevealed) {
        runCoreTimeline(root, reducedMotion);
      }
    },
    [isRevealed, reducedMotion],
  );

  const copy = EXPERIENCE_CONTENT.core;

  const handleToggleLayer = (layerId: CoreLayerId, pitch: number) => {
    const nextLayer = coreFocusLayer === layerId ? "all" : layerId;
    setCoreFocusLayer(nextLayer);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("void:audio-shift", {
          detail: { pitch: nextLayer === "all" ? 0.9 : pitch },
        }),
      );
    }
  };

  const activeDetail =
    (hoveredCode && LAYER_BY_CODE[hoveredCode]?.detail) ||
    Object.values(LAYER_BY_CODE).find((entry) => entry.id === coreFocusLayer)
      ?.detail ||
    "SELECT AN ANATOMY LAYER TO ISOLATE IN 3D";

  return (
    <section
      id={SCENE_DOM_IDS.core}
      ref={(node) => {
        ref.current = node;
        scopeRef.current = node;
      }}
      className="experience-section experience-section--core"
      aria-labelledby="scene-core-heading"
    >
      <div className="experience-section__content">
        <SceneLabel
          sceneNumber={copy.sceneNumber}
          title={copy.title}
          status={copy.fieldStatus}
        />

        <h2 id="scene-core-heading" className="experience-section__title">
          <span className="block">{copy.headlineLineOne}</span>
          <span className="block">{copy.headlineLineTwo}</span>
        </h2>

        <p className="experience-section__description">{copy.body}</p>

        <ul
          className="core-annotations"
          aria-label="Organism anatomical annotations"
        >
          {copy.annotations.map((item) => {
            const spec = LAYER_BY_CODE[item.code];
            const isSelected = Boolean(spec && coreFocusLayer === spec.id);

            return (
              <li key={item.code} className="core-annotations__entry">
                <button
                  type="button"
                  className="core-annotations__item core-annotations__button"
                  data-active={isSelected}
                  data-ui-interactive="true"
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredCode(item.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onClick={() =>
                    spec && handleToggleLayer(spec.id, spec.pitch)
                  }
                >
                  <span className="core-annotations__code">{item.code}</span>
                  <span className="core-annotations__sep" aria-hidden="true">
                    /
                  </span>
                  <span className="core-annotations__label">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="core-telemetry" aria-live="polite">
          <span className="core-telemetry__dot" aria-hidden="true" />
          <span>{activeDetail}</span>
        </p>
      </div>

      {activeSceneId === "core" && (
        <div id="void-core-pins" className="core-spatial-pins" aria-hidden="true">
          <div
            className="core-spatial-pin core-spatial-pin--membrane"
            data-active={coreFocusLayer === "membrane"}
          >
            <span className="core-spatial-pin__node" />
            <span className="core-spatial-pin__line" />
            <span className="core-spatial-pin__tag">01 / MEMBRANE VEIL</span>
          </div>

          <div
            className="core-spatial-pin core-spatial-pin--filaments"
            data-active={coreFocusLayer === "filaments"}
          >
            <span className="core-spatial-pin__node" />
            <span className="core-spatial-pin__line" />
            <span className="core-spatial-pin__tag">02 / SINGULARITY CORE</span>
          </div>

          <div
            className="core-spatial-pin core-spatial-pin--particles"
            data-active={coreFocusLayer === "particles"}
          >
            <span className="core-spatial-pin__node" />
            <span className="core-spatial-pin__line" />
            <span className="core-spatial-pin__tag">03 / PARTICLE FIELD</span>
          </div>
        </div>
      )}
    </section>
  );
}
