import type {
  SceneId,
  SceneMetadata,
  SplashCursorSceneProfile,
} from "../../../types/experience.types";

export const SCENE_IDS: readonly SceneId[] = [
  "awakening",
  "discovery",
  "core",
  "disturbance",
  "convergence",
  "stillness",
];

export const SCENE_DOM_IDS: Record<SceneId, string> = {
  awakening: "scene-awakening",
  discovery: "scene-discovery",
  core: "scene-core",
  disturbance: "scene-disturbance",
  convergence: "scene-convergence",
  stillness: "scene-stillness",
};

export const SCENE_LIST: readonly SceneMetadata[] = [
  {
    id: "awakening",
    index: 0,
    numberLabel: "01",
    title: "Awakening",
    eyebrow: "01 / 06",
    description: "An environment that notices you.",
    fieldStatus: "DORMANT",
    scrollStart: 0.0,
    scrollEnd: 0.16,
  },
  {
    id: "discovery",
    index: 1,
    numberLabel: "02",
    title: "Discovery",
    eyebrow: "02 / 06",
    description:
      "Every movement leaves a trace. Every interaction changes the space around you.",
    fieldStatus: "RESPONSIVE",
    scrollStart: 0.16,
    scrollEnd: 0.34,
  },
  {
    id: "core",
    index: 2,
    numberLabel: "03",
    title: "The Core",
    eyebrow: "03 / 06",
    description:
      "A structure in constant motion. A balance between order, energy, and change.",
    fieldStatus: "INSPECTION",
    scrollStart: 0.34,
    scrollEnd: 0.52,
  },
  {
    id: "disturbance",
    index: 3,
    numberLabel: "04",
    title: "Disturbance",
    eyebrow: "04 / 06",
    description: "Tension ripples through the membrane without breaking its form.",
    fieldStatus: "UNSTABLE",
    scrollStart: 0.52,
    scrollEnd: 0.7,
  },
  {
    id: "convergence",
    index: 4,
    numberLabel: "05",
    title: "Convergence",
    eyebrow: "05 / 06",
    description: "Every disruption creates another possibility.",
    fieldStatus: "REFORMING",
    scrollStart: 0.7,
    scrollEnd: 0.86,
  },
  {
    id: "stillness",
    index: 5,
    numberLabel: "06",
    title: "Return to Stillness",
    eyebrow: "06 / 06",
    description: "The environment settles, carrying the imprint of your presence.",
    fieldStatus: "STILL",
    scrollStart: 0.86,
    scrollEnd: 1.0,
  },
];

export const SPLASH_CURSOR_BY_SCENE: Record<SceneId, SplashCursorSceneProfile> = {
  awakening: {
    enabled: true,
    intensity: 0.68,
    splatRadius: 0.68,
    curl: 2.2,
  },
  discovery: {
    enabled: true,
    intensity: 0.85,
    splatRadius: 0.82,
    curl: 2.8,
  },
  core: {
    enabled: true,
    intensity: 0.64,
    splatRadius: 0.65,
    curl: 2.0,
  },
  disturbance: {
    enabled: true,
    intensity: 0.98,
    splatRadius: 0.95,
    curl: 4.0,
  },
  convergence: {
    enabled: true,
    intensity: 0.74,
    splatRadius: 0.74,
    curl: 2.6,
  },
  stillness: {
    enabled: true,
    intensity: 0.56,
    splatRadius: 0.58,
    curl: 1.6,
  },
};

export function getSceneById(id: SceneId): SceneMetadata {
  return SCENE_LIST.find((scene) => scene.id === id) ?? SCENE_LIST[0];
}

export function getSceneByIndex(index: number): SceneMetadata {
  const safeIndex = Math.min(SCENE_LIST.length - 1, Math.max(0, index));
  return SCENE_LIST[safeIndex];
}
