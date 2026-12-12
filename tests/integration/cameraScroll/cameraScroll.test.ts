import * as THREE from "three";
import { describe, expect, it } from "vitest";

import { SceneStateController } from "../../../src/features/experience/controller/SceneStateController";
import { CameraController } from "../../../src/features/void/camera/CameraController";
import { interpolateCameraPreset } from "../../../src/features/void/camera/cameraPresets";

describe("Camera & Scroll Integration", () => {
  it("transitions camera continuously across all six scene anchors without sudden jumps", () => {
    const sceneController = new SceneStateController();
    const cameraController = new CameraController();
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);

    const sampledZ: number[] = [];
    const seenScenes = new Set<string>();

    for (let step = 0; step <= 20; step += 1) {
      const progress = step / 20;
      const snapshot = sceneController.resolveFromProgress(progress, 0.016);
      seenScenes.add(snapshot.activeSceneId);

      cameraController.update(camera, {
        normalizedScroll: snapshot.normalizedScroll,
        pointerNdcX: 0.25,
        pointerNdcY: -0.1,
        isCompactViewport: false,
        reducedMotion: false,
        deltaSeconds: 0.032,
      });

      expect(Number.isFinite(camera.position.x)).toBe(true);
      expect(Number.isFinite(camera.position.y)).toBe(true);
      expect(Number.isFinite(camera.position.z)).toBe(true);
      sampledZ.push(camera.position.z);
    }

    expect(seenScenes.size).toBe(6);
    expect(Math.min(...sampledZ)).toBeLessThan(3.6);
    expect(sampledZ[sampledZ.length - 1]).toBeGreaterThan(3.4);
  });

  it("adapts framing for compact viewports and snaps immediately under reduced motion", () => {
    const desktop = interpolateCameraPreset(0.4, false);
    const compact = interpolateCameraPreset(0.4, true);

    expect(compact.position[2]).toBeGreaterThan(desktop.position[2]);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    const controller = new CameraController();
    controller.update(camera, {
      normalizedScroll: 0.8,
      pointerNdcX: 1,
      pointerNdcY: 1,
      isCompactViewport: false,
      reducedMotion: true,
      deltaSeconds: 0.016,
    });

    const target = interpolateCameraPreset(0.8, false);
    expect(camera.position.x).toBeCloseTo(target.position[0], 5);
  });
});
