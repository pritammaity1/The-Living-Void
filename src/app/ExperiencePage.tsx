import { useCallback, useEffect, useRef, useState } from "react";

import { useAnimeScope } from "../animation/hooks/useAnimeScope";
import { runIntroTimeline } from "../animation/timelines/introTimeline";
import { LoadingScreen } from "../components/layout/LoadingScreen";
import { PersistentCanvas } from "../components/layout/PersistentCanvas";
import { SceneProgress } from "../components/layout/SceneProgress";
import { SiteHeader } from "../components/layout/SiteHeader";
import { VoidCursorReticle } from "../components/ui/VoidCursorReticle";
import {
  SCENE_DOM_IDS,
  SPLASH_CURSOR_BY_SCENE,
} from "../features/experience/config/sceneConfig";
import { ExperienceController } from "../features/experience/controller/ExperienceController";
import { AwakeningSection } from "../features/experience/sections/AwakeningSection";
import { ConvergenceSection } from "../features/experience/sections/ConvergenceSection";
import { CoreSection } from "../features/experience/sections/CoreSection";
import { DiscoverySection } from "../features/experience/sections/DiscoverySection";
import { DisturbanceSection } from "../features/experience/sections/DisturbanceSection";
import { StillnessSection } from "../features/experience/sections/StillnessSection";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useExperienceStore } from "../state/experienceStore";
import { useSettingsStore } from "../state/settingsStore";

export function ExperiencePage() {
  const activeSceneId = useExperienceStore((state) => state.activeSceneId);
  const activeSceneIndex = useExperienceStore(
    (state) => state.activeSceneIndex,
  );
  const status = useExperienceStore((state) => state.status);
  const isCanvasReady = useExperienceStore((state) => state.isCanvasReady);
  const isNucleusReady = useExperienceStore((state) => state.isNucleusReady);
  const loadingProgress = useExperienceStore((state) => state.loadingProgress);
  const loadingMessage = useExperienceStore((state) => state.loadingMessage);
  const setLoadingState = useExperienceStore((state) => state.setLoadingState);
  const setStatus = useExperienceStore((state) => state.setStatus);

  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const qualityPreference = useSettingsStore(
    (state) => state.qualityPreference,
  );
  const setQualityPreference = useSettingsStore(
    (state) => state.setQualityPreference,
  );
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );

  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const [isCrushingLoader, setIsCrushingLoader] = useState(false);

  const controllerRef = useRef<ExperienceController | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      if (window.location.hash) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}`,
        );
      }
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    const controller = new ExperienceController();
    controllerRef.current = controller;
    controller.start();

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (status !== "initializing") {
      return;
    }

    const allCoreReady = isCanvasReady && isNucleusReady;

    if (reducedMotion && allCoreReady) {
      setLoadingState(100, "Environment active");
      setStatus("ready", null);
      return;
    }

    let rafId = 0;
    let crushDelayId: ReturnType<typeof setTimeout> | undefined;
    let progressValue = useExperienceStore.getState().loadingProgress;
    let lastTime = performance.now();

    const resolveMessage = (pct: number): string => {
      if (pct < 28) return "Preparing void environment";
      if (pct < 58) return "Synthesizing procedural nucleus";
      if (pct < 88) return "Calibrating particle ecosystem";
      return "Environment active";
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const cap = allCoreReady ? 100 : isCanvasReady ? 86 : 64;
      const rate = allCoreReady ? 78 : 52;
      progressValue = Math.min(cap, progressValue + rate * dt);
      const rounded = Math.round(progressValue);

      setLoadingState(rounded, resolveMessage(rounded));

      if (allCoreReady && rounded >= 100) {
        crushDelayId = setTimeout(() => {
          setIsCrushingLoader(true);
        }, 140);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
      }
      if (crushDelayId !== undefined) {
        clearTimeout(crushDelayId);
      }
    };
  }, [
    status,
    isCanvasReady,
    isNucleusReady,
    reducedMotion,
    setLoadingState,
    setStatus,
  ]);

  const introScopeRef = useAnimeScope<HTMLDivElement>(
    (_, root) => {
      if (status === "ready") {
        runIntroTimeline(root, reducedMotion);
      }
    },
    [status, reducedMotion],
  );

  const handleCrushComplete = useCallback(() => {
    setIsCrushingLoader(false);
    setStatus("ready", null);
  }, [setStatus]);

  const handleToggleSound = useCallback(() => {
    const nextEnabled = !soundEnabled;
    void controllerRef.current?.syncSoundPreference(nextEnabled);
  }, [soundEnabled]);

  const handleEnableSound = useCallback(() => {
    void controllerRef.current?.syncSoundPreference(true);
  }, []);

  const handleRestart = useCallback(() => {
    controllerRef.current?.restart(reducedMotion);
  }, [reducedMotion]);

  const handleQualityChange = useCallback(
    (nextQuality: typeof qualityPreference) => {
      setQualityPreference(nextQuality);
      controllerRef.current?.restart(reducedMotion);
    },
    [setQualityPreference, reducedMotion],
  );

  const cursorProfile = SPLASH_CURSOR_BY_SCENE[activeSceneId];
  const splashCursorEnabled =
    cursorProfile.enabled && !reducedMotion && status !== "fallback";

  return (
    <main
      id="living-void-experience"
      ref={introScopeRef}
      className="experience-page"
      data-status={status}
      data-custom-cursor={splashCursorEnabled ? "true" : "false"}
      aria-label="The Living Void interactive experience"
    >
      <a href={`#${SCENE_DOM_IDS.awakening}`} className="skip-link">
        Skip to experience
      </a>

      <VoidCursorReticle enabled={splashCursorEnabled} />

      <SiteHeader
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        qualityPreference={qualityPreference}
        onQualityChange={handleQualityChange}
      />

      <PersistentCanvas />

      <SceneProgress activeSceneIndex={activeSceneIndex} />

      {status === "ready" && activeSceneId === "awakening" && (
        <div className="void-scroll-whisper" aria-hidden="true">
          <span className="void-scroll-whisper__line" />
          <span className="void-scroll-whisper__label">SCROLL TO DESCEND</span>
        </div>
      )}

      {status === "initializing" && (
        <LoadingScreen
          progress={loadingProgress}
          statusMessage={loadingMessage}
          isCrushing={isCrushingLoader}
          onCrushComplete={handleCrushComplete}
        />
      )}

      <div
        className="experience-page__sections"
        data-active-scene={activeSceneId}
      >
        <AwakeningSection
          soundEnabled={soundEnabled}
          onEnableSound={handleEnableSound}
        />
        <DiscoverySection />
        <CoreSection />
        <DisturbanceSection />
        <ConvergenceSection />
        <StillnessSection onRestart={handleRestart} />
      </div>
    </main>
  );
}
