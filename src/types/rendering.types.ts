export type QualityPreference = "auto" | "performance" | "high";

export type QualityTier = "low" | "medium" | "high";

export interface QualityProfileConfig {
  tier: QualityTier;
  label: string;
  dprRange: readonly [number, number];
  particleBudget: number;
  geometryResolutionScale: number;
  enablePostEffects: boolean;
  enableGpuSimulation: boolean;
  splashCursorScale: number;
}

export interface WebGLCapabilityReport {
  hasWebGL: boolean;
  hasWebGL2: boolean;
  maxTextureSize: number;
  maxVertexTextureImageUnits: number;
  supportsFloatTextures: boolean;
  supportsHalfFloatTextures: boolean;
  rendererName: string;
  vendorName: string;
  failureReason?: string;
}

export interface GPUComputeSupport {
  supported: boolean;
  precision: "float" | "half-float" | "none";
  reason?: string;
}

export interface FrameMonitorSnapshot {
  averageFrameMs: number;
  estimatedFps: number;
  droppedFrames: number;
  sampleCount: number;
}

export interface ViewportDimensions {
  width: number;
  height: number;
  dpr: number;
  breakpoint: "xs" | "mobile" | "tablet" | "desktop" | "wide";
}
