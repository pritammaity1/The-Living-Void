export interface SharedPostLensingState {
  shockUvX: number;
  shockUvY: number;
  shockProgress: number;
  shockStrength: number;
  chargeLevel: number;
  scrollProgress: number;
  energyLevel: number;
}

export const sharedPostLensingState: SharedPostLensingState = {
  shockUvX: 0.5,
  shockUvY: 0.5,
  shockProgress: 0,
  shockStrength: 0,
  chargeLevel: 0,
  scrollProgress: 0,
  energyLevel: 0.34,
};

export function updateSharedPostLensing(next: SharedPostLensingState): void {
  sharedPostLensingState.shockUvX = next.shockUvX;
  sharedPostLensingState.shockUvY = next.shockUvY;
  sharedPostLensingState.shockProgress = next.shockProgress;
  sharedPostLensingState.shockStrength = next.shockStrength;
  sharedPostLensingState.chargeLevel = next.chargeLevel;
  sharedPostLensingState.scrollProgress = next.scrollProgress;
  sharedPostLensingState.energyLevel = next.energyLevel;
}
