import type { ShockwaveEvent } from "../../types/interaction.types";
import { clamp } from "../../utils/math/interpolation";
import { INTERACTION_LIMITS } from "./interactionConfig";

export interface PrimaryShockwaveSummary {
  origin: [number, number, number];
  progress: number;
  strength: number;
  activeCount: number;
}

export class ShockwaveManager {
  private events: ShockwaveEvent[] = [];
  private nextId = 1;

  trigger(
    origin: readonly [number, number, number],
    amplitude = 1,
    nowMs = performance.now(),
  ): ShockwaveEvent {
    if (this.events.length >= INTERACTION_LIMITS.maxShockwaves) {
      this.events.shift();
    }

    const event: ShockwaveEvent = {
      id: this.nextId,
      origin: [origin[0], origin[1], origin[2]],
      startedAt: nowMs,
      durationMs: INTERACTION_LIMITS.shockwaveDurationMs,
      maxRadius: INTERACTION_LIMITS.shockwaveMaxRadius,
      amplitude: clamp(amplitude, 0.1, 1.5),
      progress: 0,
    };

    this.nextId += 1;
    this.events.push(event);
    return event;
  }

  update(nowMs = performance.now()): readonly ShockwaveEvent[] {
    for (let i = this.events.length - 1; i >= 0; i -= 1) {
      const item = this.events[i];
      const elapsed = Math.max(0, nowMs - item.startedAt);
      const progress = elapsed / Math.max(1, item.durationMs);
      if (progress >= 1) {
        this.events.splice(i, 1);
      } else {
        item.progress = progress;
      }
    }

    return this.events;
  }

  getPrimarySummary(): PrimaryShockwaveSummary {
    if (this.events.length === 0) {
      return {
        origin: [0, 0, 0],
        progress: 0,
        strength: 0,
        activeCount: 0,
      };
    }

    const latest = this.events[this.events.length - 1];
    return {
      origin: latest.origin,
      progress: latest.progress,
      strength: latest.amplitude,
      activeCount: this.events.length,
    };
  }

  getActiveEvents(): readonly ShockwaveEvent[] {
    return this.events;
  }

  reset(): void {
    this.events = [];
  }
}
