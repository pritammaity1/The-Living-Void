import { INTERACTION_LIMITS } from "./interactionConfig";
import { isInteractiveDomTarget } from "./PointerSystem";

export interface TouchTapResult {
  isTap: boolean;
  clientX: number;
  clientY: number;
}

export class TouchInputController {
  private activeTouchId: number | null = null;
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private maxTravelSq = 0;
  private startedOnControl = false;

  handleTouchStart(event: TouchEvent): { x: number; y: number } | null {
    if (event.touches.length === 0) {
      return null;
    }

    const touch = event.touches[0];
    this.activeTouchId = touch.identifier;
    this.startX = touch.clientX;
    this.startY = touch.clientY;
    this.startTime = performance.now();
    this.maxTravelSq = 0;
    this.startedOnControl = isInteractiveDomTarget(event.target);

    if (this.startedOnControl) {
      return null;
    }

    return { x: touch.clientX, y: touch.clientY };
  }

  handleTouchMove(event: TouchEvent): { x: number; y: number } | null {
    if (this.activeTouchId === null || this.startedOnControl) {
      return null;
    }

    const touch = this.findActiveTouch(event.touches);
    if (!touch) {
      return null;
    }

    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;
    const distSq = dx * dx + dy * dy;
    if (distSq > this.maxTravelSq) {
      this.maxTravelSq = distSq;
    }

    return { x: touch.clientX, y: touch.clientY };
  }

  handleTouchEnd(event: TouchEvent): TouchTapResult | null {
    if (this.activeTouchId === null) {
      return null;
    }

    const touch = this.findActiveTouch(event.changedTouches);
    const elapsedMs = performance.now() - this.startTime;
    const wasOnControl = this.startedOnControl;

    this.activeTouchId = null;
    this.startedOnControl = false;

    if (!touch || wasOnControl) {
      return null;
    }

    const travelLimitSq =
      INTERACTION_LIMITS.tapMaxTravelPx * INTERACTION_LIMITS.tapMaxTravelPx;
    const isTap =
      this.maxTravelSq <= travelLimitSq &&
      elapsedMs <= INTERACTION_LIMITS.tapMaxDurationMs;

    return {
      isTap,
      clientX: touch.clientX,
      clientY: touch.clientY,
    };
  }

  reset(): void {
    this.activeTouchId = null;
    this.maxTravelSq = 0;
    this.startedOnControl = false;
  }

  private findActiveTouch(list: TouchList): Touch | null {
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].identifier === this.activeTouchId) {
        return list[i];
      }
    }
    return null;
  }
}
