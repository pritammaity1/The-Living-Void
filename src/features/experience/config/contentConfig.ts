import type { InteractionHintType } from "../../../types/interaction.types";

export interface CoreAnnotationItem {
  code: string;
  label: string;
}

export const EXPERIENCE_CONTENT = {
  awakening: {
    sceneNumber: 1,
    title: "Awakening",
    headline: "THE LIVING VOID",
    tagline: "An environment that notices you.",
    fieldStatus: "DORMANT",
    hintType: "move" as InteractionHintType,
    hintMessage: "MOVE TO AWAKEN",
  },
  discovery: {
    sceneNumber: 2,
    title: "Discovery",
    headline: "THE FIELD IS LISTENING.",
    body: "Every movement leaves a trace. Every interaction changes the space around you.",
    fieldStatus: "RESPONSIVE",
    hintType: "move" as InteractionHintType,
    hintMessage: "MOVE YOUR CURSOR THROUGH THE FIELD",
  },
  core: {
    sceneNumber: 3,
    title: "The Core",
    headlineLineOne: "A SYSTEM WITHOUT",
    headlineLineTwo: "A FIXED FORM.",
    body: "A structure in constant motion. A balance between order, energy, and change.",
    fieldStatus: "INSPECTION",
    hintType: "inspect" as InteractionHintType,
    hintMessage: "ORBIT AND INSPECT INTERNAL STRUCTURE",
    annotations: [
      { code: "01", label: "MEMBRANE" },
      { code: "02", label: "ENERGY FIELD" },
      { code: "03", label: "PARTICLE STRUCTURE" },
    ] satisfies readonly CoreAnnotationItem[],
  },
  disturbance: {
    sceneNumber: 4,
    title: "Disturbance",
    headline: "DISTURB THE BALANCE.",
    body: "Apply force to deform the outer boundary and scatter the surrounding field.",
    fieldStatus: "UNSTABLE",
    hintType: "click" as InteractionHintType,
    hintMessage: "CLICK OR TAP TO DISTURB",
  },
  convergence: {
    sceneNumber: 5,
    title: "Convergence",
    headline: "FORM EMERGES FROM CHAOS.",
    body: "Every disruption creates another possibility.",
    fieldStatus: "REFORMING",
    modePrompt: "FIELD MODE",
  },
  stillness: {
    sceneNumber: 6,
    title: "Return to Stillness",
    headlineLineOne: "YOU WERE NEVER",
    headlineLineTwo: "OUTSIDE THE SYSTEM.",
    body: "The field settles back into silence while preserving the memory of interaction.",
    fieldStatus: "STILL",
    restartLabel: "RE-ENTER THE EXPERIENCE",
  },
} as const;
