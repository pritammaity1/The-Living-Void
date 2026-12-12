import * as THREE from "three";

import type { SceneId } from "../../types/experience.types";
import type { ForceFieldParameters } from "../../types/interaction.types";
import { clampDeltaSeconds } from "../../utils/animation/timing";
import { ForceFieldSystem } from "./ForceFieldSystem";
import { isInteractiveDomTarget, PointerSystem } from "./PointerSystem";
import { ShockwaveManager, type PrimaryShockwaveSummary } from "./ShockwaveManager";
import { TouchInputController } from "./TouchInputController";

export interface InteractionFrameState {
  pointerWorld: THREE.Vector3;
  pointerVelocity: THREE.Vector3;
  pointerActive: number;
  chargeLevel: number;
  forceParams: ForceFieldParameters;
  shockwaveOrigin: THREE.Vector3;
  shockwaveProgress: number;
  shockwaveStrength: number;
}

export interface InteractionListeners {
  onFirstInteraction?: () => void;
  onPulse?: (intensity: number) => void;
}

/**
 * Coordinates pointer, touch, five-force field, and shockwave state outside React state.
 */
export class InteractionController {
  readonly pointerSystem = new PointerSystem();
  readonly touchController = new TouchInputController();
  readonly forceSystem = new ForceFieldSystem();
  readonly shockwaves = new ShockwaveManager();

  private readonly pointerWorld = new THREE.Vector3(0, 0, 0);
  private readonly pointerVelocity = new THREE.Vector3(0, 0, 0);
  private readonly shockwaveOrigin = new THREE.Vector3(0, 0, 0);
  private readonly rayOrigin = new THREE.Vector3();
  private readonly rayDir = new THREE.Vector3();
  private readonly worldPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly raycaster = new THREE.Raycaster();

  private attachedTarget: Window | null = null;
  private listeners: InteractionListeners;
  private notifiedFirstInteraction = false;
  private chargeLevel = 0;
  private holdStartedAt = 0;

  constructor(listeners: InteractionListeners = {}) {
    this.listeners = listeners;
  }

  attach(target: Window = window): void {
    if (this.attachedTarget === target || typeof window === "undefined") {
      return;
    }
    this.detach();
    this.attachedTarget = target;

    target.addEventListener("pointermove", this.handlePointerMove, {
      passive: true,
    });
    target.addEventListener("pointerdown", this.handlePointerDown, {
      passive: true,
    });
    target.addEventListener("pointerup", this.handlePointerUp, {
      passive: true,
    });
    target.addEventListener("pointerleave", this.handlePointerLeave, {
      passive: true,
    });
    target.addEventListener("touchstart", this.handleTouchStart, {
      passive: true,
    });
    target.addEventListener("touchmove", this.handleTouchMove, {
      passive: true,
    });
    target.addEventListener("touchend", this.handleTouchEnd, {
      passive: true,
    });
  }

  detach(): void {
    if (!this.attachedTarget) {
      return;
    }

    const target = this.attachedTarget;
    target.removeEventListener("pointermove", this.handlePointerMove);
    target.removeEventListener("pointerdown", this.handlePointerDown);
    target.removeEventListener("pointerup", this.handlePointerUp);
    target.removeEventListener("pointerleave", this.handlePointerLeave);
    target.removeEventListener("touchstart", this.handleTouchStart);
    target.removeEventListener("touchmove", this.handleTouchMove);
    target.removeEventListener("touchend", this.handleTouchEnd);
    this.attachedTarget = null;
  }

  step(
    deltaSeconds: number,
    sceneId: SceneId,
    camera?: THREE.Camera,
    nowMs = performance.now(),
  ): InteractionFrameState {
    const dt = clampDeltaSeconds(deltaSeconds);
    this.pointerSystem.stepDecay(dt);
    const activeEvents = this.shockwaves.update(nowMs);
    void activeEvents;

    const snapshot = this.pointerSystem.getSnapshot();
    if (snapshot.isPressed) {
      this.chargeLevel = Math.min(1, this.chargeLevel + dt * 1.15);
    } else {
      this.chargeLevel = Math.max(0, this.chargeLevel - dt * 3.8);
    }

    if (camera) {
      this.projectNdcToPlane(snapshot.ndcX, snapshot.ndcY, camera);
    } else {
      this.pointerWorld.set(snapshot.ndcX * 1.8, snapshot.ndcY * 1.3, 0);
    }

    this.pointerVelocity.set(snapshot.velocityX, snapshot.velocityY, 0);

    const shockwave: PrimaryShockwaveSummary = this.shockwaves.getPrimarySummary();
    this.shockwaveOrigin.set(...shockwave.origin);

    return {
      pointerWorld: this.pointerWorld,
      pointerVelocity: this.pointerVelocity,
      pointerActive: this.pointerSystem.getActivityWeight(),
      chargeLevel: this.chargeLevel,
      forceParams: this.forceSystem.getParametersForScene(sceneId),
      shockwaveOrigin: this.shockwaveOrigin,
      shockwaveProgress: shockwave.progress,
      shockwaveStrength: shockwave.strength,
    };
  }

  getPointerNdc(): readonly [number, number] {
    return this.pointerSystem.getNdc();
  }

  reset(): void {
    this.pointerSystem.reset();
    this.touchController.reset();
    this.shockwaves.reset();
    this.pointerWorld.set(0, 0, 0);
    this.pointerVelocity.set(0, 0, 0);
    this.shockwaveOrigin.set(0, 0, 0);
    this.notifiedFirstInteraction = false;
    this.chargeLevel = 0;
    this.holdStartedAt = 0;
  }

  triggerCenterShockwave(strength = 1.0): void {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    this.shockwaves.trigger([0, 0, 0], strength, now);
    this.notifyInteraction();
    this.listeners.onPulse?.(strength);
  }

  private projectNdcToPlane(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
  ): void {
    this.rayOrigin.set(ndcX, ndcY, 0.5).unproject(camera);
    this.rayDir.copy(this.rayOrigin).sub(camera.position).normalize();
    this.raycaster.set(camera.position, this.rayDir);
    const hit = this.raycaster.ray.intersectPlane(
      this.worldPlane,
      this.pointerWorld,
    );
    if (!hit) {
      this.pointerWorld.set(ndcX * 1.8, ndcY * 1.3, 0);
    }
  }

  private notifyInteraction(): void {
    if (!this.notifiedFirstInteraction) {
      this.notifiedFirstInteraction = true;
      this.listeners.onFirstInteraction?.();
    }
  }

  private handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      return;
    }
    this.pointerSystem.updateFromClient(
      event.clientX,
      event.clientY,
      window.innerWidth,
      window.innerHeight,
      event.pointerType === "pen" ? "pen" : "mouse",
      performance.now(),
    );
    this.notifyInteraction();
  };

  private handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === "touch" || isInteractiveDomTarget(event.target)) {
      return;
    }

    this.pointerSystem.updateFromClient(
      event.clientX,
      event.clientY,
      window.innerWidth,
      window.innerHeight,
      event.pointerType === "pen" ? "pen" : "mouse",
      performance.now(),
    );
    this.pointerSystem.setPressed(true);
    this.holdStartedAt = performance.now();
    this.shockwaves.trigger(
      [this.pointerWorld.x, this.pointerWorld.y, this.pointerWorld.z],
      0.85,
      this.holdStartedAt,
    );
    this.notifyInteraction();
    this.listeners.onPulse?.(0.75);
  };

  private handlePointerUp = (): void => {
    const heldMs = this.holdStartedAt > 0 ? performance.now() - this.holdStartedAt : 0;
    const releaseCharge = Math.max(this.chargeLevel, Math.min(1, heldMs / 900));
    this.pointerSystem.setPressed(false);
    this.holdStartedAt = 0;

    if (releaseCharge > 0.24) {
      const strength = 1.2 + releaseCharge * 1.15;
      this.shockwaves.trigger(
        [this.pointerWorld.x, this.pointerWorld.y, this.pointerWorld.z],
        strength,
        performance.now(),
      );
      this.listeners.onPulse?.(strength);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("void:audio-nova", {
            detail: { strength: releaseCharge },
          }),
        );
      }
    }
  };

  private handlePointerLeave = (): void => {
    this.pointerSystem.deactivate();
  };

  private handleTouchStart = (event: TouchEvent): void => {
    const point = this.touchController.handleTouchStart(event);
    if (!point) {
      return;
    }
    this.pointerSystem.updateFromClient(
      point.x,
      point.y,
      window.innerWidth,
      window.innerHeight,
      "touch",
      performance.now(),
    );
    this.notifyInteraction();
  };

  private handleTouchMove = (event: TouchEvent): void => {
    const point = this.touchController.handleTouchMove(event);
    if (!point) {
      return;
    }
    this.pointerSystem.updateFromClient(
      point.x,
      point.y,
      window.innerWidth,
      window.innerHeight,
      "touch",
      performance.now(),
    );
  };

  private handleTouchEnd = (event: TouchEvent): void => {
    const result = this.touchController.handleTouchEnd(event);
    this.pointerSystem.setPressed(false);
    if (!result?.isTap) {
      return;
    }
    this.shockwaves.trigger(
      [this.pointerWorld.x, this.pointerWorld.y, this.pointerWorld.z],
      0.9,
      performance.now(),
    );
    this.listeners.onPulse?.(0.65);
  };
}
