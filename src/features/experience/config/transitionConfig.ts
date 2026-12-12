import type {
  SceneId,
  SceneTransitionDefinition,
} from "../../../types/experience.types";

export const SCENE_TRANSITIONS: readonly SceneTransitionDefinition[] = [
  {
    id: "awakening-to-discovery",
    from: "awakening",
    to: "discovery",
    durationMs: 700,
    easing: "easeOutCubic",
    wavefrontIntensity: 0.35,
  },
  {
    id: "discovery-to-core",
    from: "discovery",
    to: "core",
    durationMs: 760,
    easing: "easeInOutCubic",
    wavefrontIntensity: 0.52,
  },
  {
    id: "core-to-disturbance",
    from: "core",
    to: "disturbance",
    durationMs: 640,
    easing: "easeOutQuint",
    wavefrontIntensity: 0.85,
  },
  {
    id: "disturbance-to-convergence",
    from: "disturbance",
    to: "convergence",
    durationMs: 820,
    easing: "easeVoidOrganic",
    wavefrontIntensity: 0.7,
  },
  {
    id: "convergence-to-stillness",
    from: "convergence",
    to: "stillness",
    durationMs: 900,
    easing: "easeInOutSine",
    wavefrontIntensity: 0.24,
  },
];

export function findSceneTransition(
  from: SceneId,
  to: SceneId,
): SceneTransitionDefinition | undefined {
  return SCENE_TRANSITIONS.find(
    (item) => item.from === from && item.to === to,
  );
}
