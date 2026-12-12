import { create } from "zustand";

import type { QualityPreference } from "../types/rendering.types";

export interface SettingsStoreState {
  soundEnabled: boolean;
  qualityPreference: QualityPreference;
  reducedMotionOverride: boolean | null;

  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  setQualityPreference: (quality: QualityPreference) => void;
  setReducedMotionOverride: (override: boolean | null) => void;
}

export const useSettingsStore = create<SettingsStoreState>((set) => ({
  soundEnabled: false,
  qualityPreference: "auto",
  reducedMotionOverride: null,

  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

  toggleSound: () =>
    set((state) => ({
      soundEnabled: !state.soundEnabled,
    })),

  setQualityPreference: (quality) => set({ qualityPreference: quality }),

  setReducedMotionOverride: (override) =>
    set({ reducedMotionOverride: override }),
}));
