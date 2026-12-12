import * as THREE from "three";

import type { GeneratedGeometryMetrics } from "../../../types/organism.types";
import type { TransferableGeometryBuffers } from "../../../types/worker.types";

/**
 * Validates that every coordinate and normal in a buffer payload is finite and non-empty.
 */
export function validateGeometryBuffers(
  buffers: TransferableGeometryBuffers,
): boolean {
  if (
    !(buffers.positions instanceof Float32Array) ||
    !(buffers.normals instanceof Float32Array) ||
    buffers.positions.length === 0 ||
    buffers.positions.length % 3 !== 0 ||
    buffers.normals.length !== buffers.positions.length
  ) {
    return false;
  }

  for (let i = 0; i < buffers.positions.length; i += 1) {
    if (
      !Number.isFinite(buffers.positions[i]) ||
      !Number.isFinite(buffers.normals[i])
    ) {
      return false;
    }
  }

  return true;
}

export function computeGeometryMetrics(
  buffers: TransferableGeometryBuffers,
): GeneratedGeometryMetrics {
  const isValid = validateGeometryBuffers(buffers);
  const vertexCount = Math.floor(buffers.positions.length / 3);
  const triangleCount = buffers.indices
    ? Math.floor(buffers.indices.length / 3)
    : Math.floor(vertexCount / 3);

  let maxDistSq = 0;
  for (let i = 0; i < buffers.positions.length; i += 3) {
    const x = buffers.positions[i];
    const y = buffers.positions[i + 1];
    const z = buffers.positions[i + 2];
    const dSq = x * x + y * y + z * z;
    if (Number.isFinite(dSq) && dSq > maxDistSq) {
      maxDistSq = dSq;
    }
  }

  return {
    vertexCount,
    triangleCount,
    boundingRadius: Math.sqrt(maxDistSq),
    isValid,
  };
}

export function buildBufferGeometryFromData(
  buffers: TransferableGeometryBuffers,
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(buffers.positions, 3),
  );
  geometry.setAttribute("normal", new THREE.BufferAttribute(buffers.normals, 3));

  if (buffers.uvs && buffers.uvs.length === (buffers.positions.length / 3) * 2) {
    geometry.setAttribute("uv", new THREE.BufferAttribute(buffers.uvs, 2));
  }

  if (buffers.indices && buffers.indices.length > 0) {
    geometry.setIndex(new THREE.BufferAttribute(buffers.indices, 1));
  }

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

export function extractTransferableBuffers(
  geometry: THREE.BufferGeometry,
): TransferableGeometryBuffers {
  const positionAttr = geometry.getAttribute("position");
  const normalAttr = geometry.getAttribute("normal");
  const uvAttr = geometry.getAttribute("uv");
  const indexAttr = geometry.getIndex();

  const positions =
    positionAttr instanceof THREE.BufferAttribute
      ? new Float32Array(positionAttr.array as ArrayLike<number>)
      : new Float32Array(0);

  const normals =
    normalAttr instanceof THREE.BufferAttribute
      ? new Float32Array(normalAttr.array as ArrayLike<number>)
      : new Float32Array(positions.length);

  const uvs =
    uvAttr instanceof THREE.BufferAttribute
      ? new Float32Array(uvAttr.array as ArrayLike<number>)
      : undefined;

  const indices =
    indexAttr instanceof THREE.BufferAttribute
      ? new Uint32Array(indexAttr.array as ArrayLike<number>)
      : undefined;

  return { positions, normals, uvs, indices };
}
