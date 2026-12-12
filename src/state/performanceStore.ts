import { create } from "zustand";

import type { ParticleSimulationBackend } from "../types/particle.types";
import type {
  GPUComputeSupport,
  QualityTier,
  WebGLCapabilityReport,
} from "../types/rendering.types";

export interface PerformanceStoreState {
  activeTier: QualityTier;
  capabilities: WebGLCapabilityReport | null;
  gpuCompute: GPUComputeSupport | null;
  simulationBackend: ParticleSimulationBackend;
  averageFps: number;
  isWebGLAvailable: boolean;
  notice: string | null;

  setActiveTier: (tier: QualityTier, notice?: string | null) => void;
  setCapabilities: (
    capabilities: WebGLCapabilityReport,
    gpuCompute: GPUComputeSupport,
  ) => void;
  setSimulationBackend: (backend: ParticleSimulationBackend) => void;
  setAverageFps: (fps: number) => void;
  setNotice: (notice: string | null) => void;
}

export const usePerformanceStore = create<PerformanceStoreState>((set) => ({
  activeTier: "medium",
  capabilities: null,
  gpuCompute: null,
  simulationBackend: "cpu",
  averageFps: 60,
  isWebGLAvailable: true,
  notice: null,

  setActiveTier: (tier, notice = null) =>
    set((state) => {
      if (state.activeTier === tier && state.notice === notice) {
        return state;
      }
      return { activeTier: tier, notice };
    }),

  setCapabilities: (capabilities, gpuCompute) =>
    set({
      capabilities,
      gpuCompute,
      isWebGLAvailable: capabilities.hasWebGL,
      simulationBackend: gpuCompute.supported
        ? "gpu"
        : capabilities.hasWebGL
          ? "cpu"
          : "disabled",
    }),

  setSimulationBackend: (backend) =>
    set((state) =>
      state.simulationBackend === backend
        ? state
        : { simulationBackend: backend },
    ),

  setAverageFps: (fps) =>
    set((state) => {
      const rounded = Math.round(fps);
      return state.averageFps === rounded ? state : { averageFps: rounded };
    }),

  setNotice: (notice) => set({ notice }),
}));
