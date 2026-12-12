import type {
  GeometryWorkerRequest,
  GeometryWorkerResponse,
  GeometryWorkerTaskType,
  TransferableGeometryBuffers,
} from "../types/worker.types";
import { createFilamentBuffers } from "../features/void/geometry/createFilamentGeometry";
import { createMembraneBuffers } from "../features/void/geometry/createMembraneGeometry";
import { createNucleusBuffers } from "../features/void/geometry/createNucleusGeometry";
import { DEFAULT_ORGANISM_ANATOMY } from "../features/void/config/organismConfig";
import type { OrganismAnatomyConfig } from "../types/organism.types";

function executeGeometryTask(
  request: GeometryWorkerRequest,
): TransferableGeometryBuffers {
  const resolutionScale = request.resolutionScale ?? 1;
  switch (request.type) {
    case "build-nucleus":
      return createNucleusBuffers(request.anatomy, resolutionScale);
    case "build-membrane":
      return createMembraneBuffers(request.anatomy, resolutionScale);
    case "build-filaments":
      return createFilamentBuffers(request.anatomy, resolutionScale);
  }
}

function collectTransferables(
  buffers: TransferableGeometryBuffers,
): Transferable[] {
  const list: Transferable[] = [];
  if (buffers.positions.buffer instanceof ArrayBuffer) {
    list.push(buffers.positions.buffer);
  }
  if (buffers.normals.buffer instanceof ArrayBuffer) {
    list.push(buffers.normals.buffer);
  }
  if (buffers.uvs && buffers.uvs.buffer instanceof ArrayBuffer) {
    list.push(buffers.uvs.buffer);
  }
  if (buffers.indices && buffers.indices.buffer instanceof ArrayBuffer) {
    list.push(buffers.indices.buffer);
  }
  return list;
}

// Register worker message handler only when running inside a Web Worker scope.
if (typeof window === "undefined" && typeof self !== "undefined") {
  self.onmessage = (event: MessageEvent<GeometryWorkerRequest>) => {
    const payload = event.data;
    if (
      !payload ||
      typeof payload.requestId !== "number" ||
      typeof payload.type !== "string" ||
      !payload.anatomy
    ) {
      return;
    }

    const startTime = performance.now();
    try {
      const buffers = executeGeometryTask(payload);
      const response: GeometryWorkerResponse = {
        requestId: payload.requestId,
        type: payload.type,
        ok: true,
        buffers,
        durationMs: performance.now() - startTime,
      };
      (self as unknown as Worker).postMessage(
        response,
        collectTransferables(buffers),
      );
    } catch (error) {
      const response: GeometryWorkerResponse = {
        requestId: payload.requestId,
        type: payload.type,
        ok: false,
        errorMessage:
          error instanceof Error ? error.message : "Geometry generation failed.",
      };
      (self as unknown as Worker).postMessage(response);
    }
  };
}

interface PendingTask {
  resolve: (buffers: TransferableGeometryBuffers) => void;
  reject: (error: Error) => void;
}

/**
 * Coordinates off-thread geometry generation with automatic main-thread fallback
 * and obsolete request discarding.
 */
export class GeometryWorkerClient {
  private worker: Worker | null = null;
  private nextRequestId = 1;
  private latestRequestByType = new Map<GeometryWorkerTaskType, number>();
  private pending = new Map<number, PendingTask>();
  private cache = new Map<string, TransferableGeometryBuffers>();

  constructor() {
    if (typeof Worker !== "undefined") {
      try {
        this.worker = new Worker(
          new URL("./geometry.workers.ts", import.meta.url),
          { type: "module" },
        );
        this.worker.onmessage = (
          event: MessageEvent<GeometryWorkerResponse>,
        ) => {
          this.handleMessage(event.data);
        };
        this.worker.onerror = () => {
          this.fallbackAndDisableWorker();
        };
      } catch {
        this.worker = null;
      }
    }
  }

  requestGeometry(
    type: GeometryWorkerTaskType,
    anatomy: OrganismAnatomyConfig = DEFAULT_ORGANISM_ANATOMY,
    resolutionScale = 1,
  ): Promise<TransferableGeometryBuffers> {
    const cacheKey = `${type}:${anatomy.seed}:${Math.round(resolutionScale * 100)}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return Promise.resolve(cached);
    }

    const requestId = this.nextRequestId;
    this.nextRequestId += 1;
    this.latestRequestByType.set(type, requestId);

    const request: GeometryWorkerRequest = {
      requestId,
      type,
      anatomy,
      resolutionScale,
    };

    if (!this.worker) {
      const syncBuffers = executeGeometryTask(request);
      this.cache.set(cacheKey, syncBuffers);
      return Promise.resolve(syncBuffers);
    }

    return new Promise((resolve, reject) => {
      this.pending.set(requestId, {
        resolve: (buffers) => {
          this.cache.set(cacheKey, buffers);
          resolve(buffers);
        },
        reject,
      });
      try {
        this.worker!.postMessage(request);
      } catch {
        this.pending.delete(requestId);
        const fallbackBuffers = executeGeometryTask(request);
        this.cache.set(cacheKey, fallbackBuffers);
        resolve(fallbackBuffers);
      }
    });
  }

  dispose(): void {
    for (const task of this.pending.values()) {
      task.reject(new Error("Geometry worker disposed."));
    }
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
  }

  private handleMessage(response: GeometryWorkerResponse): void {
    const task = this.pending.get(response.requestId);
    if (!task) {
      return;
    }
    this.pending.delete(response.requestId);

    // Discard stale responses when a newer request of the same type superseded it.
    if (this.latestRequestByType.get(response.type) !== response.requestId) {
      task.reject(new Error("Obsolete geometry response discarded."));
      return;
    }

    if (response.ok) {
      task.resolve(response.buffers);
    } else {
      task.reject(new Error(response.errorMessage));
    }
  }

  private fallbackAndDisableWorker(): void {
    for (const task of this.pending.values()) {
      task.reject(new Error("Geometry worker failed; fallback required."));
    }
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
  }
}

let sharedWorkerClient: GeometryWorkerClient | null = null;

export function getSharedGeometryWorkerClient(): GeometryWorkerClient {
  if (!sharedWorkerClient) {
    sharedWorkerClient = new GeometryWorkerClient();
  }
  return sharedWorkerClient;
}
