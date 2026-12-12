import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import { useDeviceQuality } from "../../../hooks/useDeviceQuality";
import { useDocumentVisibility } from "../../../hooks/useDocumentVisibility";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useViewport } from "../../../hooks/useViewport";
import { getLiveAudioLevels } from "../../../lib/audio/AudioController";
import { QUALITY_PROFILES } from "../../../lib/performance/performanceConfig";
import { QualityManager } from "../../../lib/performance/qualityManager";
import { applyRendererQuality } from "../../../lib/three/rendererConfig";
import { createStudioEnvironment } from "../../../lib/three/createStudioEnvMap";
import { useExperienceStore } from "../../../state/experienceStore";
import { usePerformanceStore } from "../../../state/performanceStore";
import { useSettingsStore } from "../../../state/settingsStore";
import type { QualityTier } from "../../../types/rendering.types";
import { clampDeltaSeconds } from "../../../utils/animation/timing";
import { clamp, damp, lerp, smootherstep } from "../../../utils/math/interpolation";
import { getLiveScrollProgress } from "../../experience/controller/ScrollProgressController";
import {
  InteractionController,
  type InteractionFrameState,
} from "../../interaction/InteractionController";
import { ParticleField } from "../../particles/ParticleField";
import { CameraRig } from "../camera/CameraRig";
import { ParallaxDust } from "../environment/ParallaxDust";
import { VoidTerrainFloor } from "../environment/VoidTerrainFloor";
import { FractureShards } from "../organism/FractureShards";
import { MagneticFieldLines } from "../organism/MagneticFieldLines";
import type { OrganismMoodSnapshot } from "../organism/Nucleus";
import { OrbitalArcs } from "../organism/OrbitalArcs";
import { SceneTransitionsVisuals } from "../organism/SceneTransitionsVisuals";
import { SpiralStreams } from "../organism/SpiralStreams";
import { VoidCursorWake } from "../organism/VoidCursorWake";
import { VoidOrganism } from "../organism/VoidOrganism";
import { updateSharedPostLensing } from "./postLensingState";

interface SceneAnchorMood {
  anchor: number;
  energyLevel: number;
  disturbanceLevel: number;
  membraneTension: number;
  filamentActivity: number;
  particleOpacity: number;
  targetScale: number;
}

const SCENE_MOOD_ANCHORS: readonly SceneAnchorMood[] = [
  {
    anchor: 0.0,
    energyLevel: 0.34,
    disturbanceLevel: 0.04,
    membraneTension: 0.25,
    filamentActivity: 0.38,
    particleOpacity: 0.72,
    targetScale: 0.96,
  },
  {
    anchor: 0.2,
    energyLevel: 0.56,
    disturbanceLevel: 0.14,
    membraneTension: 0.42,
    filamentActivity: 0.62,
    particleOpacity: 0.92,
    targetScale: 1.0,
  },
  {
    anchor: 0.4,
    energyLevel: 0.74,
    disturbanceLevel: 0.18,
    membraneTension: 0.52,
    filamentActivity: 0.78,
    particleOpacity: 0.85,
    targetScale: 1.04,
  },
  {
    anchor: 0.6,
    energyLevel: 0.92,
    disturbanceLevel: 0.85,
    membraneTension: 0.86,
    filamentActivity: 0.95,
    particleOpacity: 1.0,
    targetScale: 1.06,
  },
  {
    anchor: 0.8,
    energyLevel: 0.68,
    disturbanceLevel: 0.24,
    membraneTension: 0.48,
    filamentActivity: 0.74,
    particleOpacity: 0.95,
    targetScale: 1.0,
  },
  {
    anchor: 1.0,
    energyLevel: 0.26,
    disturbanceLevel: 0.02,
    membraneTension: 0.18,
    filamentActivity: 0.28,
    particleOpacity: 0.58,
    targetScale: 0.92,
  },
];

const QUALITY_LEVEL_BY_TIER: Record<QualityTier, number> = {
  low: 0.35,
  medium: 0.7,
  high: 1.0,
};

function interpolateMoodAtScroll(scrollProgress: number): SceneAnchorMood {
  const s = clamp(scrollProgress, 0, 1);
  let from = SCENE_MOOD_ANCHORS[0];
  let to = SCENE_MOOD_ANCHORS[SCENE_MOOD_ANCHORS.length - 1];

  for (let i = 0; i < SCENE_MOOD_ANCHORS.length - 1; i += 1) {
    const a = SCENE_MOOD_ANCHORS[i];
    const b = SCENE_MOOD_ANCHORS[i + 1];
    if (s >= a.anchor && s <= b.anchor) {
      from = a;
      to = b;
      break;
    }
  }

  const span = to.anchor - from.anchor;
  const t = span > 1e-6 ? smootherstep(0, 1, (s - from.anchor) / span) : 0;

  return {
    anchor: s,
    energyLevel: lerp(from.energyLevel, to.energyLevel, t),
    disturbanceLevel: lerp(from.disturbanceLevel, to.disturbanceLevel, t),
    membraneTension: lerp(from.membraneTension, to.membraneTension, t),
    filamentActivity: lerp(from.filamentActivity, to.filamentActivity, t),
    particleOpacity: lerp(from.particleOpacity, to.particleOpacity, t),
    targetScale: lerp(from.targetScale, to.targetScale, t),
  };
}

function readSmoothScrollProgress(): number {
  return getLiveScrollProgress();
}

/**
 * Coordinates the persistent organism, particle field, interaction runtime,
 * continuous scroll-mood transitions, adaptive quality, and scroll-driven camera.
 */
export function SceneComposition() {
  const { gl, camera } = useThree();
  const studioEnvRef = useRef<THREE.Texture | null>(null);
  const pmremEnvRef = useRef<THREE.Texture | null>(null);
  const viewport = useViewport();
  const systemReducedMotion = useReducedMotion();
  const isVisible = useDocumentVisibility();
  const deviceQuality = useDeviceQuality();

  const activeSceneId = useExperienceStore((state) => state.activeSceneId);
  const activeSceneIndex = useExperienceStore(
    (state) => state.activeSceneIndex,
  );
  const convergenceMode = useExperienceStore((state) => state.convergenceMode);
  const coreFocusLayer = useExperienceStore((state) => state.coreFocusLayer);
  const coreScanId = useExperienceStore((state) => state.coreScanId);
  const labParams = useExperienceStore((state) => state.labParams);
  const restartCount = useExperienceStore((state) => state.restartCount);
  const markInteracted = useExperienceStore((state) => state.markInteracted);
  const recordDisturbancePulse = useExperienceStore(
    (state) => state.recordDisturbancePulse,
  );

  const qualityPreference = useSettingsStore((state) => state.qualityPreference);
  const reducedMotionOverride = useSettingsStore(
    (state) => state.reducedMotionOverride,
  );

  const activeTier = usePerformanceStore((state) => state.activeTier);
  const capabilities = usePerformanceStore((state) => state.capabilities);
  const gpuCompute = usePerformanceStore((state) => state.gpuCompute);
  const setActiveTier = usePerformanceStore((state) => state.setActiveTier);
  const setAverageFps = usePerformanceStore((state) => state.setAverageFps);

  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;
  const isCompactViewport =
    viewport.breakpoint === "xs" ||
    viewport.breakpoint === "mobile" ||
    viewport.breakpoint === "tablet";

  const interactionController = useMemo(
    () =>
      new InteractionController({
        onFirstInteraction: markInteracted,
        onPulse: (intensity) => {
          recordDisturbancePulse();
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("void:audio-pulse", { detail: { intensity } }),
            );
          }
        },
      }),
    [markInteracted, recordDisturbancePulse],
  );

  const interactionStateRef = useRef<InteractionFrameState | null>(null);
  const moodStateRef = useRef<OrganismMoodSnapshot | null>({
    ...SCENE_MOOD_ANCHORS[0],
    transitionWave: 0,
    rotationBoost: 0,
    scrollProgress: 0,
    sceneWeights: [1, 0, 0, 0, 0, 0],
    transitionBands: [0, 0, 0, 0, 0],
    modeWeights: [1, 0, 0, 0],
    nucleusFocus: 1,
    membraneFocus: 1,
    filamentFocus: 1,
    particleFocus: 1,
    chargeLevel: 0,
    audioBass: 0,
    scanBeamY: 1.25,
    scanBeamStrength: 0,
    spikeMultiplier: 1,
    awakeningSurge: 0,
    effectiveTime: 0,
  });
  const prevScrollRef = useRef(0);
  const effectiveTimeRef = useRef(0);
  const scanProgressRef = useRef(1);
  const awakeningSurgeRef = useRef(0);
  const lastAudioChargeDispatchRef = useRef(0);
  const lastChargeSentRef = useRef(-1);
  const experienceRootRef = useRef<HTMLElement | null>(null);
  const lastTitleWeightRef = useRef(500);
  const qualityManagerRef = useRef<QualityManager | null>(null);
  const lastFpsPublishRef = useRef(0);
  const projVecRef = useRef(new THREE.Vector3());
  const corePinsElRef = useRef<HTMLElement | null>(null);
  const coreAnchors = useMemo(
    () =>
      [
        ["--core-mx", "--core-my", 0.14, 0.9, 0.2],
        ["--core-fx", "--core-fy", 0.24, 0.04, 0.25],
        ["--core-px", "--core-py", 0.94, -0.44, 0.15],
      ] as const,
    [],
  );

  useEffect(() => {
    interactionController.attach(window);
    const handleCenterPulse = (event: Event) => {
      const custom = event as CustomEvent<{ strength?: number }>;
      interactionController.triggerCenterShockwave(custom.detail?.strength ?? 1.0);
    };
    const handleAwakeningSurge = () => {
      awakeningSurgeRef.current = 1;
    };
    window.addEventListener("void:pulse", handleCenterPulse);
    window.addEventListener("void:awakening-surge", handleAwakeningSurge);
    return () => {
      window.removeEventListener("void:pulse", handleCenterPulse);
      window.removeEventListener("void:awakening-surge", handleAwakeningSurge);
      interactionController.detach();
    };
  }, [interactionController]);

  useEffect(() => {
    if (coreScanId > 0) {
      scanProgressRef.current = 0;
    }
  }, [coreScanId]);

  useEffect(() => {
    if (restartCount > 0) {
      interactionController.reset();
    }
  }, [restartCount, interactionController]);

  useEffect(() => {
    if (!qualityManagerRef.current) {
      qualityManagerRef.current = new QualityManager(
        deviceQuality.recommendedTier,
      );
    }

    const result = qualityManagerRef.current.configure({
      preference: qualityPreference,
      recommendedTier: deviceQuality.recommendedTier,
      capabilities,
    });
    setActiveTier(result.tier, result.notice);
  }, [
    qualityPreference,
    deviceQuality.recommendedTier,
    capabilities,
    setActiveTier,
  ]);

  useEffect(() => {
    applyRendererQuality(gl, activeTier, viewport.dpr);
  }, [gl, activeTier, viewport.dpr]);

  useEffect(() => {
    const assets = createStudioEnvironment(gl);
    studioEnvRef.current = assets.shaderEnvTexture;
    pmremEnvRef.current = assets.pmremTexture;
    return () => {
      studioEnvRef.current = null;
      pmremEnvRef.current = null;
      assets.dispose();
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    if (!isVisible) {
      return;
    }

    const dt = clampDeltaSeconds(rawDelta);
    const deltaMs = rawDelta * 1000;
    const manager = qualityManagerRef.current;
    if (manager) {
      manager.recordFrame(deltaMs);
      const now = performance.now();
      const adaptation = manager.evaluate(now);
      if (adaptation.changed) {
        setActiveTier(adaptation.tier, adaptation.notice);
      }
      if (now - lastFpsPublishRef.current >= 1200) {
        lastFpsPublishRef.current = now;
        setAverageFps(manager.getAverageFps());
      }
    }

    const scrollProgress = readSmoothScrollProgress();
    const scrollDelta = Math.abs(scrollProgress - prevScrollRef.current);
    prevScrollRef.current = scrollProgress;

    const targetMood = interpolateMoodAtScroll(scrollProgress);
    const currentMood = moodStateRef.current;
    const qualityScale = QUALITY_LEVEL_BY_TIER[activeTier];

    // Apply Convergence mode modifiers smoothly to the persistent organism
    let modeEnergyBoost = 0;
    let modeDisturbanceBoost = 0;
    let modeTensionBoost = 0;
    let modeFilamentBoost = 0;
    let modeScaleOffset = 0;
    let modeRotationBoost = 0;
    if (convergenceMode === "energy") {
      modeEnergyBoost = 0.48;
      modeFilamentBoost = 0.5;
      modeScaleOffset = 0.06;
    } else if (convergenceMode === "fracture") {
      modeDisturbanceBoost = 0.78;
      modeTensionBoost = 0.65;
      modeScaleOffset = 0.12;
    } else if (convergenceMode === "spiral") {
      modeEnergyBoost = 0.26;
      modeFilamentBoost = 0.35;
      modeTensionBoost = 0.22;
      modeRotationBoost = 0.75;
    }

    if (currentMood) {
      const lambda = reducedMotion ? 18 : activeTier === "high" ? 5.2 : 6.4;
      currentMood.energyLevel = damp(
        currentMood.energyLevel,
        clamp(targetMood.energyLevel + modeEnergyBoost, 0, 1.25),
        lambda,
        dt,
      );
      currentMood.disturbanceLevel = damp(
        currentMood.disturbanceLevel,
        clamp(targetMood.disturbanceLevel + modeDisturbanceBoost, 0, 1.25),
        lambda,
        dt,
      );
      currentMood.membraneTension = damp(
        currentMood.membraneTension,
        clamp(targetMood.membraneTension + modeTensionBoost, 0, 1.25),
        lambda,
        dt,
      );
      currentMood.filamentActivity = damp(
        currentMood.filamentActivity,
        clamp(targetMood.filamentActivity + modeFilamentBoost, 0, 1.25),
        lambda,
        dt,
      );
      currentMood.particleOpacity = damp(
        currentMood.particleOpacity,
        targetMood.particleOpacity,
        lambda,
        dt,
      );
      currentMood.targetScale = damp(
        currentMood.targetScale,
        targetMood.targetScale + modeScaleOffset,
        lambda,
        dt,
      );
      currentMood.rotationBoost = damp(
        currentMood.rotationBoost,
        modeRotationBoost,
        lambda,
        dt,
      );

      currentMood.scrollProgress = damp(
        currentMood.scrollProgress,
        scrollProgress,
        8.5,
        dt,
      );

      for (let i = 0; i < SCENE_MOOD_ANCHORS.length; i += 1) {
        const anchor = SCENE_MOOD_ANCHORS[i].anchor;
        const targetSceneWeight = clamp(
          1 - Math.abs(scrollProgress - anchor) / 0.22,
          0,
          1,
        );
        currentMood.sceneWeights[i] = damp(
          currentMood.sceneWeights[i],
          targetSceneWeight,
          6.8,
          dt,
        );
      }

      // Compute continuous bell-curve weights for each of the 5 inter-scene transition bands
      for (let b = 0; b < 5; b += 1) {
        const startAnchor = SCENE_MOOD_ANCHORS[b].anchor;
        const endAnchor = SCENE_MOOD_ANCHORS[b + 1].anchor;
        const span = endAnchor - startAnchor;
        const localT =
          span > 1e-6 ? clamp((scrollProgress - startAnchor) / span, 0, 1) : 0;
        const bell =
          localT > 0.001 && localT < 0.999 ? Math.sin(Math.PI * localT) : 0;
        currentMood.transitionBands[b] = damp(
          currentMood.transitionBands[b],
          bell,
          7.2,
          dt,
        );
      }

      // Smoothly damp 4-channel mode weights (organic, energy, fracture, spiral)
      const targetWeights: [number, number, number, number] = [
        convergenceMode === "organic" ? 1 : 0,
        convergenceMode === "energy" ? 1 : 0,
        convergenceMode === "fracture" ? 1 : 0,
        convergenceMode === "spiral" ? 1 : 0,
      ];
      for (let i = 0; i < 4; i += 1) {
        currentMood.modeWeights[i] = damp(
          currentMood.modeWeights[i],
          targetWeights[i],
          lambda * 1.15,
          dt,
        );
      }

      // Smoothly damp anatomical focus weights in scene 03 / The Core
      let targetNucleusFocus = 1;
      let targetMembraneFocus = 1;
      let targetFilamentFocus = 1;
      let targetParticleFocus = 1;
      if (activeSceneId === "core" && coreFocusLayer !== "all") {
        if (coreFocusLayer === "membrane") {
          targetMembraneFocus = 1.45;
          targetNucleusFocus = 0.52;
          targetFilamentFocus = 0.25;
          targetParticleFocus = 0.28;
        } else if (coreFocusLayer === "filaments") {
          targetFilamentFocus = 1.48;
          targetNucleusFocus = 0.48;
          targetMembraneFocus = 0.24;
          targetParticleFocus = 0.36;
        } else if (coreFocusLayer === "particles") {
          targetParticleFocus = 1.4;
          targetNucleusFocus = 0.4;
          targetMembraneFocus = 0.24;
          targetFilamentFocus = 0.3;
        }
      }
      currentMood.nucleusFocus = damp(
        currentMood.nucleusFocus,
        targetNucleusFocus,
        7.5,
        dt,
      );
      currentMood.membraneFocus = damp(
        currentMood.membraneFocus,
        targetMembraneFocus,
        7.5,
        dt,
      );
      currentMood.filamentFocus = damp(
        currentMood.filamentFocus,
        targetFilamentFocus,
        7.5,
        dt,
      );
      currentMood.particleFocus = damp(
        currentMood.particleFocus,
        targetParticleFocus,
        7.5,
        dt,
      );

      const waveTarget = reducedMotion
        ? 0
        : clamp(scrollDelta * 52 * qualityScale, 0, 1);
      currentMood.transitionWave = damp(
        currentMood.transitionWave,
        waveTarget,
        waveTarget > currentMood.transitionWave ? 12 : 3.2,
        dt,
      );
    }

    interactionStateRef.current = interactionController.step(
      rawDelta,
      activeSceneId,
      camera,
    );

    const liveInteraction = interactionStateRef.current;
    const chargeLevel = reducedMotion ? 0 : (liveInteraction?.chargeLevel ?? 0);
    const audioLevels = getLiveAudioLevels();

    if (currentMood) {
      if (!labParams.frozen && !reducedMotion) {
        effectiveTimeRef.current += dt;
      }
      currentMood.effectiveTime = effectiveTimeRef.current;
      currentMood.chargeLevel = chargeLevel;
      currentMood.audioBass = damp(currentMood.audioBass, audioLevels.bass, 12, dt);
      currentMood.spikeMultiplier = labParams.spikeIntensity;

      if (awakeningSurgeRef.current > 0.002) {
        awakeningSurgeRef.current = damp(awakeningSurgeRef.current, 0, 2.2, dt);
      } else {
        awakeningSurgeRef.current = 0;
      }
      currentMood.awakeningSurge = awakeningSurgeRef.current;

      if (scanProgressRef.current < 1) {
        scanProgressRef.current = Math.min(1, scanProgressRef.current + dt * 1.15);
        currentMood.scanBeamY = lerp(1.25, -1.25, scanProgressRef.current);
        currentMood.scanBeamStrength = Math.sin(Math.PI * scanProgressRef.current) * 1.35;
      } else {
        currentMood.scanBeamStrength = damp(currentMood.scanBeamStrength, 0, 10, dt);
      }
    }

    if (typeof window !== "undefined") {
      const nowMs = performance.now();
      const chargeDelta = Math.abs(chargeLevel - lastChargeSentRef.current);
      if (
        (chargeDelta > 0.03 && nowMs - lastAudioChargeDispatchRef.current >= 45) ||
        (chargeLevel === 0 && lastChargeSentRef.current !== 0)
      ) {
        lastAudioChargeDispatchRef.current = nowMs;
        lastChargeSentRef.current = chargeLevel;
        window.dispatchEvent(
          new CustomEvent("void:audio-charge", {
            detail: { level: chargeLevel },
          }),
        );
      }
    }

    if (liveInteraction) {
      let shockUvX = 0.5;
      let shockUvY = 0.5;
      if (liveInteraction.shockwaveProgress > 0 && liveInteraction.shockwaveProgress < 1) {
        const pv = projVecRef.current.copy(liveInteraction.shockwaveOrigin).project(camera);
        shockUvX = clamp(pv.x * 0.5 + 0.5, 0.08, 0.92);
        shockUvY = clamp(pv.y * 0.5 + 0.5, 0.08, 0.92);
      }
      updateSharedPostLensing({
        shockUvX,
        shockUvY,
        shockProgress: liveInteraction.shockwaveProgress,
        shockStrength: liveInteraction.shockwaveStrength,
        chargeLevel,
        scrollProgress,
        energyLevel: currentMood?.energyLevel ?? 0.34,
      });
    }

    if (!reducedMotion && typeof document !== "undefined") {
      const energy = currentMood?.energyLevel ?? 0.34;
      const disturbance = currentMood?.disturbanceLevel ?? 0;
      const nextWeight =
        Math.round(
          clamp(472 + energy * 68 + disturbance * 52 + chargeLevel * 100, 460, 680) / 4,
        ) * 4;
      if (Math.abs(nextWeight - lastTitleWeightRef.current) >= 4) {
        lastTitleWeightRef.current = nextWeight;
        if (!experienceRootRef.current?.isConnected) {
          experienceRootRef.current = document.getElementById("living-void-experience");
        }
        experienceRootRef.current?.style.setProperty(
          "--void-title-wght",
          String(nextWeight),
        );
      }
    }

    if (
      activeSceneId === "core" &&
      typeof document !== "undefined" &&
      !isCompactViewport
    ) {
      if (!corePinsElRef.current?.isConnected) {
        corePinsElRef.current = document.getElementById("void-core-pins");
      }
      const pinsEl = corePinsElRef.current;
      if (pinsEl) {
        const pv = projVecRef.current;
        for (let i = 0; i < coreAnchors.length; i += 1) {
          const [varX, varY, ax, ay, az] = coreAnchors[i];
          pv.set(ax, ay, az).project(camera);
          const px = clamp((pv.x * 0.5 + 0.5) * 100, 12, 88);
          const py = clamp((-pv.y * 0.5 + 0.5) * 100, 16, 86);
          pinsEl.style.setProperty(varX, `${px.toFixed(2)}%`);
          pinsEl.style.setProperty(varY, `${py.toFixed(2)}%`);
        }
      }
    }
  });

  const getPointerNdc = useCallback(
    () => interactionController.getPointerNdc(),
    [interactionController],
  );
  const getChargeLevel = useCallback(
    () => interactionStateRef.current?.chargeLevel ?? 0,
    [],
  );

  const fallbackMood =
    SCENE_MOOD_ANCHORS[activeSceneIndex] ?? SCENE_MOOD_ANCHORS[0];
  const profile = QUALITY_PROFILES[activeTier];
  const qualityLevel = QUALITY_LEVEL_BY_TIER[activeTier];

  return (
    <>
      <CameraRig
        getScrollProgress={readSmoothScrollProgress}
        getPointerNdc={getPointerNdc}
        getChargeLevel={getChargeLevel}
        isCompactViewport={isCompactViewport}
        reducedMotion={reducedMotion}
      />

      <VoidTerrainFloor
        reducedMotion={reducedMotion}
        qualityLevel={qualityLevel}
        moodStateRef={moodStateRef}
      />

      <ParallaxDust
        count={activeTier === "low" ? 60 : activeTier === "medium" ? 110 : 160}
        reducedMotion={reducedMotion}
        moodStateRef={moodStateRef}
      />

      <VoidOrganism
        resolutionScale={profile.geometryResolutionScale}
        reducedMotion={reducedMotion}
        energyLevel={fallbackMood.energyLevel}
        disturbanceLevel={fallbackMood.disturbanceLevel}
        membraneTension={fallbackMood.membraneTension}
        filamentActivity={fallbackMood.filamentActivity}
        qualityLevel={qualityLevel}
        targetScale={fallbackMood.targetScale}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
        envTextureRef={studioEnvRef}
        pmremEnvRef={pmremEnvRef}
      />

      <OrbitalArcs
        reducedMotion={reducedMotion}
        moodStateRef={moodStateRef}
      />

      <MagneticFieldLines
        reducedMotion={reducedMotion}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
      />

      <FractureShards
        count={activeTier === "low" ? 20 : 44}
        reducedMotion={reducedMotion}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
      />

      <SpiralStreams
        reducedMotion={reducedMotion}
        moodStateRef={moodStateRef}
      />

      <SceneTransitionsVisuals
        reducedMotion={reducedMotion}
        moodStateRef={moodStateRef}
      />

      <VoidCursorWake
        enabled={!reducedMotion}
        reducedMotion={reducedMotion}
        interactionStateRef={interactionStateRef}
      />

      <ParticleField
        particleBudget={profile.particleBudget}
        mode={convergenceMode}
        allowGpu={profile.enableGpuSimulation}
        gpuCompute={gpuCompute ?? { supported: false, precision: "none" }}
        reducedMotion={reducedMotion}
        pixelRatio={viewport.dpr}
        opacityScale={fallbackMood.particleOpacity}
        turbulenceScale={labParams.turbulenceScale}
        swirlScale={labParams.swirlScale}
        frozen={labParams.frozen}
        interactionStateRef={interactionStateRef}
        moodStateRef={moodStateRef}
      />
    </>
  );
}
