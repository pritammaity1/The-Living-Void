import { useCallback, useEffect, useMemo, useState } from "react";
import { Canvas, type RootState } from "@react-three/fiber";

import { ExperienceFallback } from "../../../components/layout/ExperienceFallback";
import { useDocumentVisibility } from "../../../hooks/useDocumentVisibility";
import { useViewport } from "../../../hooks/useViewport";
import { detectWebGLCapabilities } from "../../../lib/three/capabilities";
import { evaluateGPUComputeSupport } from "../../../lib/three/gpuCapabilities";
import {
  applyRendererQuality,
  createVoidRendererConfig,
} from "../../../lib/three/rendererConfig";
import { useExperienceStore } from "../../../state/experienceStore";
import { usePerformanceStore } from "../../../state/performanceStore";
import { VoidScene } from "./VoidScene";

/**
 * Single persistent React Three Fiber Canvas across the six-scene journey.
 */
export function VoidCanvas() {
  const viewport = useViewport();
  const isVisible = useDocumentVisibility();

  const setStatus = useExperienceStore((state) => state.setStatus);
  const setLoadingState = useExperienceStore((state) => state.setLoadingState);
  const markCanvasReady = useExperienceStore((state) => state.markCanvasReady);
  const activeTier = usePerformanceStore((state) => state.activeTier);
  const setCapabilities = usePerformanceStore((state) => state.setCapabilities);

  const [contextLost, setContextLost] = useState(false);

  const capabilities = useMemo(() => detectWebGLCapabilities(), []);
  const gpuSupport = useMemo(
    () => evaluateGPUComputeSupport(capabilities),
    [capabilities],
  );

  useEffect(() => {
    setCapabilities(capabilities, gpuSupport);

    if (!capabilities.hasWebGL) {
      setStatus(
        "fallback",
        capabilities.failureReason ?? "WebGL context could not be initialized.",
      );
      setLoadingState(100, "Fallback presentation active");
    }
  }, [capabilities, gpuSupport, setCapabilities, setStatus, setLoadingState]);

  const rendererConfig = useMemo(
    () => createVoidRendererConfig(activeTier, capabilities),
    [activeTier, capabilities],
  );

  const handleCanvasCreated = useCallback(
    (state: RootState) => {
      const renderer = state.gl;
      applyRendererQuality(renderer, activeTier, viewport.dpr);

      const dom = renderer.domElement;
      const handleContextLost = (event: Event) => {
        event.preventDefault();
        setContextLost(true);
        setStatus("fallback", "WebGL rendering context was lost.");
      };
      const handleContextRestored = () => {
        setContextLost(false);
        setStatus("ready", null);
      };

      dom.addEventListener("webglcontextlost", handleContextLost);
      dom.addEventListener("webglcontextrestored", handleContextRestored);

      markCanvasReady();
    },
    [activeTier, viewport.dpr, markCanvasReady, setStatus],
  );

  if (!capabilities.hasWebGL || contextLost) {
    return (
      <ExperienceFallback
        reason={
          capabilities.failureReason ??
          "WebGL context was interrupted on this device."
        }
      />
    );
  }

  return (
    <Canvas
      dpr={[rendererConfig.dprBounds[0], rendererConfig.dprBounds[1]]}
      frameloop={isVisible ? "always" : "demand"}
      gl={{
        antialias: rendererConfig.antialias,
        alpha: rendererConfig.alpha,
        depth: rendererConfig.depth,
        stencil: rendererConfig.stencil,
        powerPreference: rendererConfig.powerPreference,
      }}
      camera={{
        position: [-0.45, 0.18, 4.35],
        fov: 42,
        near: 0.1,
        far: 60,
      }}
      onCreated={handleCanvasCreated}
    >
      <VoidScene />
    </Canvas>
  );
}
