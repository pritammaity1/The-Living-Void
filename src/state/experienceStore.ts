import { create } from "zustand";

import type {
  ConvergenceMode,
  CoreLayerId,
  ExperienceLifecycleStatus,
  SceneId,
} from "../types/experience.types";

export interface VoidLabParams {
  turbulenceScale: number;
  swirlScale: number;
  spikeIntensity: number;
  frozen: boolean;
}

export interface ExperienceStoreState {
  activeSceneId: SceneId;
  activeSceneIndex: number;
  convergenceMode: ConvergenceMode;
  coreFocusLayer: CoreLayerId;
  coreScanId: number;
  disturbancePulseCount: number;
  lastPulseTimestamp: number;
  labParams: VoidLabParams;
  status: ExperienceLifecycleStatus;
  loadingProgress: number;
  loadingMessage: string;
  isCanvasReady: boolean;
  isNucleusReady: boolean;
  hasInteracted: boolean;
  restartCount: number;
  fallbackReason: string | null;

  setActiveScene: (sceneId: SceneId, sceneIndex: number) => void;
  setConvergenceMode: (mode: ConvergenceMode) => void;
  setCoreFocusLayer: (layer: CoreLayerId) => void;
  recordDisturbancePulse: () => void;
  setLabParams: (partial: Partial<VoidLabParams>) => void;
  resetLabParams: () => void;
  setStatus: (status: ExperienceLifecycleStatus, reason?: string | null) => void;
  setLoadingState: (progress: number, message: string) => void;
  markCanvasReady: () => void;
  markNucleusReady: () => void;
  markInteracted: () => void;
  triggerRestart: () => void;
  resetExperienceState: () => void;
}

const INITIAL_SCENE_ID: SceneId = "awakening";

const DEFAULT_LAB_PARAMS: VoidLabParams = {
  turbulenceScale: 1,
  swirlScale: 1,
  spikeIntensity: 1,
  frozen: false,
};

export const useExperienceStore = create<ExperienceStoreState>((set) => ({
  activeSceneId: INITIAL_SCENE_ID,
  activeSceneIndex: 0,
  convergenceMode: "organic",
  coreFocusLayer: "all",
  coreScanId: 0,
  disturbancePulseCount: 0,
  lastPulseTimestamp: 0,
  labParams: { ...DEFAULT_LAB_PARAMS },
  status: "initializing",
  loadingProgress: 0,
  loadingMessage: "Preparing void environment",
  isCanvasReady: false,
  isNucleusReady: false,
  hasInteracted: false,
  restartCount: 0,
  fallbackReason: null,

  setActiveScene: (sceneId, sceneIndex) =>
    set((state) => {
      if (
        state.activeSceneId === sceneId &&
        state.activeSceneIndex === sceneIndex
      ) {
        return state;
      }
      return {
        activeSceneId: sceneId,
        activeSceneIndex: sceneIndex,
      };
    }),

  setConvergenceMode: (mode) =>
    set((state) =>
      state.convergenceMode === mode ? state : { convergenceMode: mode },
    ),

  setCoreFocusLayer: (layer) =>
    set((state) =>
      state.coreFocusLayer === layer
        ? state
        : {
            coreFocusLayer: layer,
            coreScanId: state.coreScanId + 1,
          },
    ),

  setLabParams: (partial) =>
    set((state) => ({
      labParams: { ...state.labParams, ...partial },
    })),

  resetLabParams: () =>
    set({
      labParams: { ...DEFAULT_LAB_PARAMS },
    }),

  recordDisturbancePulse: () =>
    set((state) => ({
      disturbancePulseCount: state.disturbancePulseCount + 1,
      lastPulseTimestamp: Date.now(),
      hasInteracted: true,
    })),

  setStatus: (status, reason = null) =>
    set({
      status,
      fallbackReason: reason,
    }),

  setLoadingState: (progress, message) =>
    set({
      loadingProgress: Math.min(100, Math.max(0, Math.round(progress))),
      loadingMessage: message,
    }),

  markCanvasReady: () => set({ isCanvasReady: true }),

  markNucleusReady: () =>
    set((state) => (state.isNucleusReady ? state : { isNucleusReady: true })),

  markInteracted: () =>
    set((state) => (state.hasInteracted ? state : { hasInteracted: true })),

  triggerRestart: () =>
    set((state) => ({
      activeSceneId: INITIAL_SCENE_ID,
      activeSceneIndex: 0,
      convergenceMode: "organic",
      coreFocusLayer: "all",
      disturbancePulseCount: 0,
      lastPulseTimestamp: 0,
      restartCount: state.restartCount + 1,
    })),

  resetExperienceState: () =>
    set({
      activeSceneId: INITIAL_SCENE_ID,
      activeSceneIndex: 0,
      convergenceMode: "organic",
      coreFocusLayer: "all",
      disturbancePulseCount: 0,
      lastPulseTimestamp: 0,
      status: "initializing",
      loadingProgress: 0,
      loadingMessage: "Preparing void environment",
      isCanvasReady: false,
      isNucleusReady: false,
      hasInteracted: false,
      fallbackReason: null,
    }),
}));
