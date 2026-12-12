import { useEffect, useRef } from "react";

export interface LoadingPaperCrushProps {
  posterSrc?: string;
  onReadyToTakeOver?: () => void;
  onComplete: () => void;
}

const IMPLODE_MS = 180;
const EXPAND_MS = 560;
const TOTAL_DURATION_MS = IMPLODE_MS + EXPAND_MS;

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/**
 * Hardware-composited Singularity Aperture Iris reveal.
 * Animates exclusively via GPU transform & opacity (zero per-frame mask rasterization)
 * so the 3D Awakening surge renders at locked frame rate.
 */
export function LoadingPaperCrush({
  onReadyToTakeOver,
  onComplete,
}: LoadingPaperCrushProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const echoRingRef = useRef<HTMLDivElement>(null);
  const pinpointRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const takeOverFiredRef = useRef(false);

  const onReadyRef = useRef(onReadyToTakeOver);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onReadyRef.current = onReadyToTakeOver;
    onCompleteRef.current = onComplete;
  }, [onReadyToTakeOver, onComplete]);

  useEffect(() => {
    const ring = ringRef.current;
    const echoRing = echoRingRef.current;
    const pinpoint = pinpointRef.current;
    if (!ring || !echoRing || !pinpoint) {
      onCompleteRef.current();
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      onReadyRef.current?.();
      onCompleteRef.current();
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const finish = () => {
      if (completedRef.current) {
        return;
      }
      completedRef.current = true;
      onCompleteRef.current();
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;

      if (elapsed < IMPLODE_MS) {
        const p = Math.min(1, elapsed / IMPLODE_MS);
        const eased = p * p;
        const shrinkScale = 1 - eased * 0.92;
        ring.style.opacity = `${(0.4 + eased * 0.6).toFixed(3)}`;
        ring.style.transform = `translate3d(-50%, -50%, 0) scale(${shrinkScale.toFixed(4)})`;
        echoRing.style.opacity = "0";
        pinpoint.style.opacity = `${eased.toFixed(3)}`;
        pinpoint.style.transform = `translate3d(-50%, -50%, 0) scale(${(0.45 + eased * 1.35).toFixed(3)})`;
      } else {
        if (!takeOverFiredRef.current) {
          takeOverFiredRef.current = true;
          onReadyRef.current?.();
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("void:awakening-surge"));
            window.dispatchEvent(
              new CustomEvent("void:pulse", { detail: { strength: 1.2 } }),
            );
          }
        }

        const p = Math.min(1, (elapsed - IMPLODE_MS) / EXPAND_MS);
        const expand = easeOutExpo(p);

        const ringScale = 0.08 + expand * 8.5;
        ring.style.opacity = `${Math.max(0, 1 - p * 1.15).toFixed(3)}`;
        ring.style.transform = `translate3d(-50%, -50%, 0) scale(${ringScale.toFixed(4)})`;

        const echoScale = 0.08 + expand * 5.2;
        echoRing.style.opacity = `${Math.max(0, (1 - p) * 0.55).toFixed(3)}`;
        echoRing.style.transform = `translate3d(-50%, -50%, 0) scale(${echoScale.toFixed(4)})`;

        pinpoint.style.opacity = `${Math.max(0, 1 - p * 3.8).toFixed(3)}`;
        pinpoint.style.transform = `translate3d(-50%, -50%, 0) scale(${(1.8 + p * 2.2).toFixed(3)})`;
      }

      if (elapsed >= TOTAL_DURATION_MS) {
        finish();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="loading-aperture-reveal" aria-hidden="true">
      <div ref={ringRef} className="loading-aperture-reveal__ring" />
      <div ref={echoRingRef} className="loading-aperture-reveal__echo" />
      <div ref={pinpointRef} className="loading-aperture-reveal__pinpoint" />
    </div>
  );
}
