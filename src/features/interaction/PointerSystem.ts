import type { NormalizedPointerState } from "../../types/interaction.types";
import { clamp, damp, lerp } from "../../utils/math/interpolation";
import { INTERACTION_LIMITS } from "./interactionConfig";

export function isInteractiveDomTarget(target: EventTarget | null): boolean {
  if (!target || typeof Element === "undefined" || !(target instanceof Element)) {
    return false;
  }
  return target.closest(INTERACTION_LIMITS.interactiveTargetSelector) !== null;
}

export class PointerSystem {
  private readonly state: NormalizedPointerState = {
    x: 0.5,
    y: 0.5,
    ndcX: 0,
    ndcY: 0,
    velocityX: 0,
    velocityY: 0,
    speed: 0,
    isActive: false,
    isPressed: false,
    inputType: "none",
    lastUpdatedAt: 0,
  };

  private activityWeight = 0;

  updateFromClient(
    clientX: number,
    clientY: number,
    viewportWidth: number,
    viewportHeight: number,
    inputType: NormalizedPointerState["inputType"],
    nowMs: number,
  ): void {
    const safeW = Math.max(1, viewportWidth);
    const safeH = Math.max(1, viewportHeight);

    const nextX = clamp(clientX / safeW, 0, 1);
    const nextY = clamp(clientY / safeH, 0, 1);
    const nextNdcX = nextX * 2 - 1;
    const nextNdcY = -(nextY * 2 - 1);

    const dtSec =
      this.state.lastUpdatedAt > 0
        ? Math.max(0.004, (nowMs - this.state.lastUpdatedAt) / 1000)
        : 0.016;

    const rawVx = clamp(
      (nextNdcX - this.state.ndcX) / dtSec,
      -INTERACTION_LIMITS.maxVelocity,
      INTERACTION_LIMITS.maxVelocity,
    );
    const rawVy = clamp(
      (nextNdcY - this.state.ndcY) / dtSec,
      -INTERACTION_LIMITS.maxVelocity,
      INTERACTION_LIMITS.maxVelocity,
    );

    this.state.x = nextX;
    this.state.y = nextY;
    this.state.ndcX = nextNdcX;
    this.state.ndcY = nextNdcY;
    this.state.velocityX = lerp(
      this.state.velocityX,
      rawVx,
      INTERACTION_LIMITS.velocitySmoothing,
    );
    this.state.velocityY = lerp(
      this.state.velocityY,
      rawVy,
      INTERACTION_LIMITS.velocitySmoothing,
    );
    this.state.speed = Math.hypot(this.state.velocityX, this.state.velocityY);
    this.state.isActive = true;
    this.state.inputType = inputType;
    this.state.lastUpdatedAt = nowMs;
    this.activityWeight = 1;
  }

  setPressed(pressed: boolean): void {
    this.state.isPressed = pressed;
  }

  deactivate(): void {
    this.state.isActive = false;
    this.state.isPressed = false;
  }

  stepDecay(deltaSeconds: number): void {
    if (deltaSeconds <= 0) {
      return;
    }

    this.state.velocityX = damp(this.state.velocityX, 0, 6.5, deltaSeconds);
    this.state.velocityY = damp(this.state.velocityY, 0, 6.5, deltaSeconds);
    this.state.speed = Math.hypot(this.state.velocityX, this.state.velocityY);

    const targetActivity = this.state.isActive ? 1 : 0;
    this.activityWeight = damp(
      this.activityWeight,
      targetActivity,
      INTERACTION_LIMITS.idleDecayLambda,
      deltaSeconds,
    );
  }

  getActivityWeight(): number {
    return this.activityWeight;
  }

  getSnapshot(): NormalizedPointerState {
    return { ...this.state };
  }

  getNdc(): readonly [number, number] {
    return [this.state.ndcX, this.state.ndcY];
  }

  reset(): void {
    this.state.x = 0.5;
    this.state.y = 0.5;
    this.state.ndcX = 0;
    this.state.ndcY = 0;
    this.state.velocityX = 0;
    this.state.velocityY = 0;
    this.state.speed = 0;
    this.state.isActive = false;
    this.state.isPressed = false;
    this.state.inputType = "none";
    this.state.lastUpdatedAt = 0;
    this.activityWeight = 0;
  }
}
