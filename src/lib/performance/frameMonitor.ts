import type { FrameMonitorSnapshot } from "../../types/rendering.types";
import { QUALITY_HYSTERESIS } from "./performanceConfig";

/**
 * Zero-allocation ring buffer monitor for frame-time stability tracking.
 */
export class FrameMonitor {
  private readonly samples: Float32Array;
  private readonly longFrameThresholdMs: number;
  private cursor = 0;
  private filled = 0;

  constructor(
    windowSize = QUALITY_HYSTERESIS.sampleWindowSize,
    longFrameThresholdMs = QUALITY_HYSTERESIS.longFrameThresholdMs,
  ) {
    this.samples = new Float32Array(Math.max(8, windowSize));
    this.longFrameThresholdMs = longFrameThresholdMs;
  }

  recordFrame(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
      return;
    }

    // Clamp outlier spikes from browser tab backgrounding so they don't skew averages.
    const clampedMs = Math.min(deltaMs, 120);
    this.samples[this.cursor] = clampedMs;
    this.cursor = (this.cursor + 1) % this.samples.length;
    if (this.filled < this.samples.length) {
      this.filled += 1;
    }
  }

  getSnapshot(): FrameMonitorSnapshot & { longFrameRatio: number } {
    if (this.filled === 0) {
      return {
        averageFrameMs: 16.67,
        estimatedFps: 60,
        droppedFrames: 0,
        sampleCount: 0,
        longFrameRatio: 0,
      };
    }

    let sumMs = 0;
    let droppedFrames = 0;

    for (let i = 0; i < this.filled; i += 1) {
      const sample = this.samples[i];
      sumMs += sample;
      if (sample > this.longFrameThresholdMs) {
        droppedFrames += 1;
      }
    }

    const averageFrameMs = sumMs / this.filled;
    const estimatedFps = averageFrameMs > 0 ? 1000 / averageFrameMs : 60;

    return {
      averageFrameMs,
      estimatedFps,
      droppedFrames,
      sampleCount: this.filled,
      longFrameRatio: droppedFrames / this.filled,
    };
  }

  reset(): void {
    this.samples.fill(0);
    this.cursor = 0;
    this.filled = 0;
  }
}
