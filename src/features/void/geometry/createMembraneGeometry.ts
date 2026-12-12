import * as THREE from "three";

import type { OrganismAnatomyConfig } from "../../../types/organism.types";
import type { TransferableGeometryBuffers } from "../../../types/worker.types";
import {
  GEOMETRY_CONFIG,
  resolveGridResolution,
} from "../config/geometryConfig";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { createOrganicSurfaceBuffers } from "./createOrganicSurface";
import { buildBufferGeometryFromData } from "./geometryUtils";

/**
 * Generates the outer semi-transparent membrane derived from the nucleus implicit field.
 */
export function createMembraneBuffers(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
  resolutionScale = 1,
): TransferableGeometryBuffers {
  const resolution = resolveGridResolution(
    anatomy.gridResolution,
    resolutionScale * GEOMETRY_CONFIG.membraneResolutionFactor,
  );
  return createOrganicSurfaceBuffers(anatomy, {
    resolution,
    shellOffset: anatomy.membraneShellOffset,
  });
}

export function createMembraneGeometry(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
  resolutionScale = 1,
): THREE.BufferGeometry {
  const buffers = createMembraneBuffers(anatomy, resolutionScale);
  return buildBufferGeometryFromData(buffers);
}
