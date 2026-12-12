export type ForceType =
  | "attraction"
  | "repulsion"
  | "vortex"
  | "wake"
  | "distortion";

export type InteractionHintType =
  | "move"
  | "click"
  | "inspect"
  | "scroll"
  | "touch";

export interface NormalizedPointerState {
  x: number;
  y: number;
  ndcX: number;
  ndcY: number;
  velocityX: number;
  velocityY: number;
  speed: number;
  isActive: boolean;
  isPressed: boolean;
  inputType: "mouse" | "touch" | "pen" | "none";
  lastUpdatedAt: number;
}

export interface ForceFieldWeights {
  attraction: number;
  repulsion: number;
  vortex: number;
  wake: number;
  distortion: number;
}

export interface ForceFieldParameters {
  radius: number;
  maxStrength: number;
  falloffExponent: number;
  weights: ForceFieldWeights;
}

export interface ShockwaveEvent {
  id: number;
  origin: [number, number, number];
  startedAt: number;
  durationMs: number;
  maxRadius: number;
  amplitude: number;
  progress: number;
}

export interface InteractionRuntimeSnapshot {
  pointer: NormalizedPointerState;
  worldTarget: [number, number, number];
  activeShockwaves: readonly ShockwaveEvent[];
  energyImpulse: number;
}
