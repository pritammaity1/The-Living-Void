import type { SceneId } from "../../../types/experience.types";
import { clamp, lerp, lerpTuple3, smootherstep } from "../../../utils/math/interpolation";

export interface CameraPreset {
  sceneId: SceneId;
  anchorProgress: number;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  parallaxScale: number;
}

export const SCENE_CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    sceneId: "awakening",
    anchorProgress: 0.0,
    position: [-0.52, 0.14, 3.95],
    lookAt: [-0.36, 0.02, 0],
    fov: 42,
    parallaxScale: 0.14,
  },
  {
    sceneId: "discovery",
    anchorProgress: 0.2,
    position: [-0.42, 0.28, 3.85],
    lookAt: [-0.32, 0.04, 0],
    fov: 43,
    parallaxScale: 0.22,
  },
  {
    sceneId: "core",
    anchorProgress: 0.4,
    position: [0.18, 0.08, 2.75],
    lookAt: [0.05, 0.02, 0.22],
    fov: 40,
    parallaxScale: 0.12,
  },
  {
    sceneId: "disturbance",
    anchorProgress: 0.6,
    position: [-0.82, -0.22, 3.65],
    lookAt: [-0.15, 0.0, 0],
    fov: 46,
    parallaxScale: 0.26,
  },
  {
    sceneId: "convergence",
    anchorProgress: 0.8,
    position: [0.22, 0.15, 3.35],
    lookAt: [-0.12, 0.02, 0],
    fov: 42,
    parallaxScale: 0.16,
  },
  {
    sceneId: "stillness",
    anchorProgress: 1.0,
    position: [-0.08, -0.92, 5.35],
    lookAt: [-0.04, -0.84, 0],
    fov: 39,
    parallaxScale: 0.06,
  },
];

export interface InterpolatedCameraTarget {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  parallaxScale: number;
}

/**
 * Smoothly interpolates camera framing along the six-scene scroll timeline.
 */
export function interpolateCameraPreset(
  normalizedScroll: number,
  isCompactViewport = false,
): InterpolatedCameraTarget {
  const safeScroll = clamp(normalizedScroll, 0, 1);

  let fromPreset = SCENE_CAMERA_PRESETS[0];
  let toPreset = SCENE_CAMERA_PRESETS[SCENE_CAMERA_PRESETS.length - 1];

  for (let i = 0; i < SCENE_CAMERA_PRESETS.length - 1; i += 1) {
    const current = SCENE_CAMERA_PRESETS[i];
    const next = SCENE_CAMERA_PRESETS[i + 1];
    if (safeScroll >= current.anchorProgress && safeScroll <= next.anchorProgress) {
      fromPreset = current;
      toPreset = next;
      break;
    }
  }

  const span = toPreset.anchorProgress - fromPreset.anchorProgress;
  const localT =
    span > 1e-6 ? (safeScroll - fromPreset.anchorProgress) / span : 0;
  const easedT = smootherstep(0, 1, localT);

  const position = lerpTuple3(fromPreset.position, toPreset.position, easedT);
  const lookAt = lerpTuple3(fromPreset.lookAt, toPreset.lookAt, easedT);
  const fov = lerp(fromPreset.fov, toPreset.fov, easedT);
  const parallaxScale = lerp(
    fromPreset.parallaxScale,
    toPreset.parallaxScale,
    easedT,
  );

  // Center the organism slightly more on mobile/tablet stacked layouts
  if (isCompactViewport) {
    lookAt[0] *= 0.25;
    position[0] *= 0.45;
    position[2] *= 1.14;
    position[1] -= 0.14;
  }

  return {
    position,
    lookAt,
    fov,
    parallaxScale,
  };
}
