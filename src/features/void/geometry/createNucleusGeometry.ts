import * as THREE from "three";

import type { OrganismAnatomyConfig } from "../../../types/organism.types";
import type { TransferableGeometryBuffers } from "../../../types/worker.types";
import { resolveGridResolution } from "../config/geometryConfig";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { createOrganicSurfaceBuffers } from "./createOrganicSurface";
import { buildBufferGeometryFromData } from "./geometryUtils";

export function createNucleusBuffers(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
  resolutionScale = 1,
): TransferableGeometryBuffers {
  const resolution = resolveGridResolution(
    anatomy.gridResolution,
    resolutionScale,
  );
  return createOrganicSurfaceBuffers(anatomy, {
    resolution,
    shellOffset: 0,
  });
}

export function createNucleusGeometry(
  anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
  resolutionScale = 1,
): THREE.BufferGeometry {
  const buffers = createNucleusBuffers(anatomy, resolutionScale);
  return buildBufferGeometryFromData(buffers);
}
