import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

import { clamp } from "../../../utils/math/interpolation";
import { isInteractiveDomTarget } from "../../interaction/PointerSystem";
import { CameraController } from "./CameraController";

export interface CameraRigProps {
  getScrollProgress: () => number;
  getPointerNdc?: () => readonly [number, number];
  getChargeLevel?: () => number;
  isCompactViewport?: boolean;
  reducedMotion?: boolean;
}

/**
 * React Three Fiber mount for the continuous scroll-driven CameraController
 * with spring-damped click-drag orbital inspection.
 */
export function CameraRig({
  getScrollProgress,
  getPointerNdc,
  getChargeLevel,
  isCompactViewport = false,
  reducedMotion = false,
}: CameraRigProps) {
  const { camera } = useThree();
  const controller = useMemo(() => new CameraController(), []);
  const dragStateRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    yaw: 0,
    pitch: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleDown = (event: PointerEvent) => {
      if (event.button !== 0 || isInteractiveDomTarget(event.target)) {
        return;
      }
      dragStateRef.current.dragging = true;
      dragStateRef.current.lastX = event.clientX;
      dragStateRef.current.lastY = event.clientY;
    };

    const handleMove = (event: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.dragging || reducedMotion) {
        return;
      }
      const dx = (event.clientX - state.lastX) / Math.max(320, window.innerWidth);
      const dy = (event.clientY - state.lastY) / Math.max(320, window.innerHeight);
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      state.yaw = clamp(state.yaw - dx * 2.2, -0.75, 0.75);
      state.pitch = clamp(state.pitch + dy * 1.6, -0.45, 0.45);
    };

    const handleUp = () => {
      dragStateRef.current.dragging = false;
    };

    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    window.addEventListener("pointercancel", handleUp, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [reducedMotion]);

  useFrame((_, delta) => {
    const [ndcX, ndcY] = getPointerNdc ? getPointerNdc() : [0, 0];
    const drag = dragStateRef.current;

    if (!drag.dragging) {
      const spring = Math.exp(-3.4 * Math.min(delta, 0.05));
      drag.yaw *= spring;
      drag.pitch *= spring;
    }

    controller.update(camera, {
      normalizedScroll: getScrollProgress(),
      pointerNdcX: ndcX,
      pointerNdcY: ndcY,
      dragYaw: drag.yaw,
      dragPitch: drag.pitch,
      chargeLevel: getChargeLevel ? getChargeLevel() : 0,
      isCompactViewport,
      reducedMotion,
      deltaSeconds: delta,
    });
  });

  return null;
}
