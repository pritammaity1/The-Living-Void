import type * as THREE from "three";

import type { ParticleSimulationBackend } from "../../../types/particle.types";
import type { GPUComputeSupport } from "../../../types/rendering.types";
import type { ParticleDataBundle, SimulationStepContext } from "../../particles/particleTypes";
import { CPUSimulationFallback } from "./CPUSimulationFallback";
import { GPUSimulation } from "./GPUSimulation";

export interface SimulationFrameOutput {
  backend: ParticleSimulationBackend;
  positionTexture: THREE.Texture | null;
  positionsArray: Float32Array;
}

/**
 * Coordinates GPU ping-pong simulation with seamless CPU fallback.
 */
export class ParticleSimulation {
  private backend: ParticleSimulationBackend;
  private gpuSim: GPUSimulation | null = null;
  private readonly cpuFallback: CPUSimulationFallback;
  private readonly bundle: ParticleDataBundle;

  constructor(options: {
    bundle: ParticleDataBundle;
    gpuCompute: GPUComputeSupport;
    allowGpu: boolean;
    reducedMotion: boolean;
  }) {
    this.bundle = options.bundle;
    this.cpuFallback = new CPUSimulationFallback(options.bundle);

    if (options.reducedMotion) {
      this.backend = "reduced";
      return;
    }

    if (options.allowGpu && options.gpuCompute.supported) {
      try {
        this.gpuSim = new GPUSimulation(options.bundle, options.gpuCompute);
        this.backend = "gpu";
        return;
      } catch {
        this.gpuSim = null;
      }
    }

    this.backend = "cpu";
  }

  step(
    renderer: THREE.WebGLRenderer | null,
    context: SimulationStepContext,
  ): SimulationFrameOutput {
    if (this.backend === "reduced" || this.backend === "disabled") {
      return {
        backend: this.backend,
        positionTexture: null,
        positionsArray: this.bundle.positions,
      };
    }

    if (this.backend === "gpu" && this.gpuSim && renderer) {
      const texture = this.gpuSim.step(renderer, context);
      if (texture && this.gpuSim.isHealthy) {
        return {
          backend: "gpu",
          positionTexture: texture,
          positionsArray: this.bundle.positions,
        };
      }

      // Degrade cleanly to CPU if GPU render-target pass fails at runtime
      this.gpuSim.dispose();
      this.gpuSim = null;
      this.backend = "cpu";
    }

    const positionsArray = this.cpuFallback.step(context);
    return {
      backend: "cpu",
      positionTexture: null,
      positionsArray,
    };
  }

  getActiveBackend(): ParticleSimulationBackend {
    return this.backend;
  }

  dispose(): void {
    this.gpuSim?.dispose();
    this.gpuSim = null;
  }
}
