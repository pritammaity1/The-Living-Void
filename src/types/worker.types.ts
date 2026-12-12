import type { OrganismAnatomyConfig } from "./organism.types";

export type GeometryWorkerTaskType =
  | "build-nucleus"
  | "build-membrane"
  | "build-filaments";

export interface GeometryWorkerRequest {
  requestId: number;
  type: GeometryWorkerTaskType;
  anatomy: OrganismAnatomyConfig;
  resolutionScale?: number;
}

export interface TransferableGeometryBuffers {
  positions: Float32Array;
  normals: Float32Array;
  indices?: Uint32Array;
  uvs?: Float32Array;
}

export interface GeometryWorkerSuccessResponse {
  requestId: number;
  type: GeometryWorkerTaskType;
  ok: true;
  buffers: TransferableGeometryBuffers;
  durationMs: number;
}

export interface GeometryWorkerErrorResponse {
  requestId: number;
  type: GeometryWorkerTaskType;
  ok: false;
  errorMessage: string;
}

export type GeometryWorkerResponse =
  | GeometryWorkerSuccessResponse
  | GeometryWorkerErrorResponse;
