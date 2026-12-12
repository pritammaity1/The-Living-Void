import type { OrganismAnatomyConfig } from "../../../types/organism.types";

/**
 * Canonical asymmetrical bio-digital nucleus anatomy (`docs/03-ORGANISM-ANATOMY.md`),
 * calibrated to `docs/references/organism/void-organism-approved.png`.
 */
export const DEFAULT_ORGANISM_ANATOMY: OrganismAnatomyConfig = {
  seed: 1337,
  gridResolution: 40,
  boundsHalfExtent: 1.68,
  isoLevel: 0,
  lobes: [
    {
      id: "primary-lobe-a",
      role: "primary",
      center: [-0.02, 0.44, 0.04],
      radius: 0.42,
      blendSmoothness: 0.24,
      weight: 1.0,
    },
    {
      id: "primary-lobe-b",
      role: "primary",
      center: [-0.56, -0.24, 0.08],
      radius: 0.41,
      blendSmoothness: 0.24,
      weight: 1.0,
    },
    {
      id: "primary-lobe-c",
      role: "primary",
      center: [0.38, -0.28, -0.02],
      radius: 0.36,
      blendSmoothness: 0.22,
      weight: 0.96,
    },
    {
      id: "secondary-lobe-d",
      role: "rear",
      center: [0.66, 0.34, -0.22],
      radius: 0.24,
      blendSmoothness: 0.2,
      weight: 0.92,
    },
  ],
  recess: {
    center: [-0.04, 0.0, 0.3],
    radius: 0.27,
    depth: 0.24,
    softness: 0.18,
  },
  membraneScale: 1.12,
  membraneShellOffset: 0.21,
  primaryFilamentCount: 16,
  secondaryFilamentCount: 16,
};
