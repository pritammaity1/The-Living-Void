import { useState } from "react";

import { useAnimeScope } from "../../../animation/hooks/useAnimeScope";
import { useScrollReveal } from "../../../animation/hooks/useScrollReveal";
import { runConvergenceTimeline } from "../../../animation/timelines/convergenceTimeline";
import { ModeSelector } from "../../../components/ui/ModeSelector";
import { SceneLabel } from "../../../components/ui/SceneLabel";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useExperienceStore } from "../../../state/experienceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import type { ConvergenceMode } from "../../../types/experience.types";
import { EXPERIENCE_CONTENT } from "../config/contentConfig";
import { SCENE_DOM_IDS } from "../config/sceneConfig";

const MODE_PITCH: Record<ConvergenceMode, number> = {
  organic: 0.85,
  energy: 1.35,
  fracture: 1.55,
  spiral: 1.15,
};

export function ConvergenceSection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>(0.2);
  const [labOpen, setLabOpen] = useState(false);
  const convergenceMode = useExperienceStore((state) => state.convergenceMode);
  const setConvergenceMode = useExperienceStore(
    (state) => state.setConvergenceMode,
  );
  const labParams = useExperienceStore((state) => state.labParams);
  const setLabParams = useExperienceStore((state) => state.setLabParams);
  const resetLabParams = useExperienceStore((state) => state.resetLabParams);
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const scopeRef = useAnimeScope<HTMLElement>(
    (_, root) => {
      if (isRevealed) {
        runConvergenceTimeline(root, reducedMotion);
      }
    },
    [isRevealed, reducedMotion],
  );

  const copy = EXPERIENCE_CONTENT.convergence;

  return (
    <section
      id={SCENE_DOM_IDS.convergence}
      ref={(node) => {
        ref.current = node;
        scopeRef.current = node;
      }}
      className="experience-section experience-section--convergence"
      aria-labelledby="scene-convergence-heading"
    >
      <div className="experience-section__content">
        <SceneLabel
          sceneNumber={copy.sceneNumber}
          title={copy.title}
          status={copy.fieldStatus}
        />

        <h2
          id="scene-convergence-heading"
          className="experience-section__title"
        >
          {copy.headline}
        </h2>

        <p className="experience-section__description">{copy.body}</p>

        <div
          className="experience-section__controls"
          data-ui-interactive="true"
        >
          <ModeSelector
            value={convergenceMode}
            onChange={(nextMode) => {
              setConvergenceMode(nextMode);
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("void:pulse", { detail: { strength: 0.6 } }),
                );
                window.dispatchEvent(
                  new CustomEvent("void:audio-shift", {
                    detail: { pitch: MODE_PITCH[nextMode] },
                  }),
                );
              }
            }}
          />

          <div className="void-lab-bar">
            <button
              type="button"
              className="void-lab-btn"
              data-active={labOpen ? "true" : "false"}
              aria-expanded={labOpen}
              onClick={() => setLabOpen((prev) => !prev)}
            >
              <span>TUNE FIELD</span>
              <span className="void-lab-btn__caret">{labOpen ? "−" : "+"}</span>
            </button>

            <button
              type="button"
              className="void-lab-btn"
              data-active={labParams.frozen ? "true" : "false"}
              aria-pressed={labParams.frozen}
              onClick={() => setLabParams({ frozen: !labParams.frozen })}
            >
              {labParams.frozen ? "RESUME" : "FREEZE"}
            </button>

            <button
              type="button"
              className="void-lab-btn void-lab-btn--accent"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("void:capture-frame"));
                }
              }}
            >
              CAPTURE 4K ↗
            </button>
          </div>

          {labOpen && (
            <div className="void-lab-drawer" role="group" aria-label="Void Lab field parameters">
              <label className="void-lab-control">
                <span className="void-lab-control__header">
                  <span>TURBULENCE</span>
                  <span>{labParams.turbulenceScale.toFixed(2)}×</span>
                </span>
                <input
                  className="void-lab-slider"
                  type="range"
                  min={0.2}
                  max={2.4}
                  step={0.05}
                  value={labParams.turbulenceScale}
                  onChange={(e) =>
                    setLabParams({ turbulenceScale: Number(e.target.value) })
                  }
                />
              </label>

              <label className="void-lab-control">
                <span className="void-lab-control__header">
                  <span>SWIRL VELOCITY</span>
                  <span>{labParams.swirlScale.toFixed(2)}×</span>
                </span>
                <input
                  className="void-lab-slider"
                  type="range"
                  min={0.1}
                  max={2.4}
                  step={0.05}
                  value={labParams.swirlScale}
                  onChange={(e) =>
                    setLabParams({ swirlScale: Number(e.target.value) })
                  }
                />
              </label>

              <label className="void-lab-control">
                <span className="void-lab-control__header">
                  <span>FERRO SPIKES</span>
                  <span>{labParams.spikeIntensity.toFixed(2)}×</span>
                </span>
                <input
                  className="void-lab-slider"
                  type="range"
                  min={0.25}
                  max={2.4}
                  step={0.05}
                  value={labParams.spikeIntensity}
                  onChange={(e) =>
                    setLabParams({ spikeIntensity: Number(e.target.value) })
                  }
                />
              </label>

              <div className="void-lab-drawer__footer">
                <button
                  type="button"
                  className="void-lab-reset"
                  onClick={resetLabParams}
                >
                  RESET DEFAULTS
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
