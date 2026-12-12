export type SceneId =
  | "awakening"
  | "discovery"
  | "core"
  | "disturbance"
  | "convergence"
  | "stillness";

export type ConvergenceMode = "organic" | "energy" | "fracture" | "spiral";

export type CoreLayerId = "all" | "membrane" | "filaments" | "particles";

export type ExperienceLifecycleStatus =
  | "initializing"
  | "ready"
  | "fallback"
  | "error";

export interface SceneMetadata {
  id: SceneId;
  index: number;
  numberLabel: string;
  title: string;
  eyebrow: string;
  description: string;
  fieldStatus: string;
  scrollStart: number;
  scrollEnd: number;
}

export interface SceneTransitionDefinition {
  id: string;
  from: SceneId;
  to: SceneId;
  durationMs: number;
  easing: string;
  wavefrontIntensity: number;
}

export interface SceneProgressSnapshot {
  activeSceneId: SceneId;
  activeSceneIndex: number;
  normalizedScroll: number;
  sceneLocalProgress: number;
  scrollVelocity: number;
  direction: 1 | -1 | 0;
}

export interface SplashCursorSceneProfile {
  enabled: boolean;
  intensity: number;
  splatRadius: number;
  curl: number;
}
