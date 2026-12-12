import { SCENE_LIST } from "../../features/experience/config/sceneConfig";
import { useExperienceStore } from "../../state/experienceStore";
import { usePerformanceStore } from "../../state/performanceStore";

const TIER_BADGE: Record<string, string> = {
  low: "PERF",
  medium: "BALANCED",
  high: "HIGH",
};

/**
 * Compact monospace WebGL / FPS telemetry chip balanced opposite the quality dock.
 */
export function VoidTelemetryChip() {
  const activeSceneIndex = useExperienceStore(
    (state) => state.activeSceneIndex,
  );
  const averageFps = usePerformanceStore((state) => state.averageFps);
  const activeTier = usePerformanceStore((state) => state.activeTier);
  const simulationBackend = usePerformanceStore(
    (state) => state.simulationBackend,
  );
  const capabilities = usePerformanceStore((state) => state.capabilities);

  const sceneMeta = SCENE_LIST[activeSceneIndex] ?? SCENE_LIST[0];
  const gpuLabel = capabilities?.hasWebGL2 ? "WEBGL2" : "WEBGL";
  const fpsDisplay = Math.max(1, Math.round(averageFps));
  const simLabel = simulationBackend === "gpu" ? "GPU-SIM" : "CPU-SIM";

  return (
    <aside
      className="void-telemetry-chip"
      aria-label="Live runtime diagnostics"
    >
      <span className="void-telemetry-chip__item">
        <span className="void-telemetry-chip__accent">
          {sceneMeta.numberLabel}/06
        </span>{" "}
        {sceneMeta.fieldStatus}
      </span>

      <span className="void-telemetry-chip__sep" aria-hidden="true">
        /
      </span>

      <span className="void-telemetry-chip__item">{fpsDisplay} FPS</span>

      <span className="void-telemetry-chip__sep" aria-hidden="true">
        /
      </span>

      <span className="void-telemetry-chip__item">
        {gpuLabel} · {simLabel} · {TIER_BADGE[activeTier] ?? "AUTO"}
      </span>
    </aside>
  );
}
