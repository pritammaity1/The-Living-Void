import * as THREE from "three";

import { clampDeltaSeconds } from "../../../utils/animation/timing";
import { damp } from "../../../utils/math/interpolation";
import { interpolateCameraPreset } from "./cameraPresets";

export interface CameraUpdateInput {
  normalizedScroll: number;
  pointerNdcX: number;
  pointerNdcY: number;
  dragYaw?: number;
  dragPitch?: number;
  chargeLevel?: number;
  isCompactViewport: boolean;
  reducedMotion: boolean;
  deltaSeconds: number;
}

/**
 * Sole owner of real-time Three.js camera choreography and pointer parallax.
 */
export class CameraController {
  private readonly currentPosition = new THREE.Vector3(-0.45, 0.18, 4.35);
  private readonly currentLookAt = new THREE.Vector3(-0.32, 0.02, 0);
  private currentFov = 42;
  private initialized = false;

  update(camera: THREE.Camera, input: CameraUpdateInput): void {
    const target = interpolateCameraPreset(
      input.normalizedScroll,
      input.isCompactViewport,
    );

    const parallax = input.reducedMotion ? 0 : target.parallaxScale;
    const dragX = input.reducedMotion ? 0 : (input.dragYaw ?? 0) * 1.15;
    const dragY = input.reducedMotion ? 0 : (input.dragPitch ?? 0) * 0.72;
    const goalX = target.position[0] + input.pointerNdcX * parallax + dragX;
    const goalY = target.position[1] + input.pointerNdcY * parallax * 0.65 + dragY;
    const goalZ = target.position[2] - Math.abs(input.dragYaw ?? 0) * 0.25;
    const chargeCompression = input.reducedMotion
      ? 0
      : (input.chargeLevel ?? 0) * 5.0;
    const targetFov = Math.max(26, target.fov - chargeCompression);

    if (!this.initialized || input.reducedMotion) {
      this.currentPosition.set(goalX, goalY, goalZ);
      this.currentLookAt.set(target.lookAt[0], target.lookAt[1], target.lookAt[2]);
      this.currentFov = targetFov;
      this.initialized = true;
    } else {
      const dt = clampDeltaSeconds(input.deltaSeconds);
      const lambda = 9.4;
      this.currentPosition.x = damp(this.currentPosition.x, goalX, lambda, dt);
      this.currentPosition.y = damp(this.currentPosition.y, goalY, lambda, dt);
      this.currentPosition.z = damp(this.currentPosition.z, goalZ, lambda, dt);

      this.currentLookAt.x = damp(
        this.currentLookAt.x,
        target.lookAt[0],
        lambda,
        dt,
      );
      this.currentLookAt.y = damp(
        this.currentLookAt.y,
        target.lookAt[1],
        lambda,
        dt,
      );
      this.currentLookAt.z = damp(
        this.currentLookAt.z,
        target.lookAt[2],
        lambda,
        dt,
      );

      this.currentFov = damp(this.currentFov, targetFov, lambda, dt);
    }

    camera.position.copy(this.currentPosition);
    camera.lookAt(this.currentLookAt);

    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - this.currentFov) > 0.02) {
        camera.fov = this.currentFov;
        camera.updateProjectionMatrix();
      }
    }
  }

  reset(): void {
    this.initialized = false;
  }
}
