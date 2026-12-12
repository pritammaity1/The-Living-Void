import { useEffect, useRef, useState } from "react";

import { LoadingPaperCrush } from "./LoadingPaperCrush";

interface LoadingScreenProps {
  progress: number;
  statusMessage: string;
  isCrushing?: boolean;
  onCrushComplete?: () => void;
}

const DIAL_CIRCUMFERENCE = 2 * Math.PI * 106;
const BLOB_POINTS = 28;
const CX = 140;
const CY = 140;

function buildSmoothLiquidPath(
  phase: number,
  progressRatio: number,
  baseRadius: number,
  harmonicBoost: number,
): string {
  const pts: Array<[number, number]> = [];
  const ampA = (2.2 + progressRatio * 10.5) * harmonicBoost;
  const ampB = (1.1 + progressRatio * 6.8) * harmonicBoost;

  for (let i = 0; i < BLOB_POINTS; i += 1) {
    const theta = (i / BLOB_POINTS) * Math.PI * 2;
    const lobeA = Math.sin(theta * 5 + phase * 1.45);
    const lobeB = Math.cos(theta * 8 - phase * 2.1);
    const breath = Math.sin(phase * 0.9 + theta * 2) * 1.8;
    const r = baseRadius + lobeA * ampA + lobeB * ampB + breath;
    pts.push([CX + Math.cos(theta) * r, CY + Math.sin(theta) * r]);
  }

  // Closed quadratic midpoint spline for silky liquid-ferrofluid curvature
  const firstMidX = (pts[BLOB_POINTS - 1][0] + pts[0][0]) * 0.5;
  const firstMidY = (pts[BLOB_POINTS - 1][1] + pts[0][1]) * 0.5;
  let d = `M ${firstMidX.toFixed(2)} ${firstMidY.toFixed(2)}`;

  for (let i = 0; i < BLOB_POINTS; i += 1) {
    const next = pts[(i + 1) % BLOB_POINTS];
    const midX = (pts[i][0] + next[0]) * 0.5;
    const midY = (pts[i][1] + next[1]) * 0.5;
    d += ` Q ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }

  return `${d} Z`;
}

export function LoadingScreen({
  progress,
  statusMessage,
  isCrushing = false,
  onCrushComplete,
}: LoadingScreenProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const magCanvasRef = useRef<HTMLCanvasElement>(null);
  const outerBlobRef = useRef<SVGPathElement>(null);
  const innerBlobRef = useRef<SVGPathElement>(null);
  const outerCaliperRef = useRef<SVGCircleElement>(null);
  const innerCaliperRef = useRef<SVGCircleElement>(null);

  const [webglTookOver, setWebglTookOver] = useState(false);

  const normalizedProgress = Number.isFinite(progress)
    ? Math.min(100, Math.max(0, Math.round(progress)))
    : 0;

  const progressRef = useRef(normalizedProgress);
  useEffect(() => {
    progressRef.current = normalizedProgress;
  }, [normalizedProgress]);

  useEffect(() => {
    const outerBlob = outerBlobRef.current;
    const innerBlob = innerBlobRef.current;
    const outerCaliper = outerCaliperRef.current;
    const innerCaliper = innerCaliperRef.current;
    if (!outerBlob || !innerBlob || typeof window === "undefined") {
      return;
    }

    if (isCrushing) {
      return;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReduced) {
      outerBlob.setAttribute(
        "d",
        buildSmoothLiquidPath(0, progressRef.current / 100, 48, 0.7),
      );
      innerBlob.setAttribute(
        "d",
        buildSmoothLiquidPath(1.2, progressRef.current / 100, 34, 0.5),
      );
      return;
    }

    let rafId = 0;
    let phase = 0;
    let smoothedRatio = progressRef.current / 100;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const targetRatio = progressRef.current / 100;
      smoothedRatio += (targetRatio - smoothedRatio) * Math.min(1, dt * 8);
      phase += dt * (1.2 + smoothedRatio * 2.2);

      const outerR = 32 + smoothedRatio * 24;
      const innerR = 20 + smoothedRatio * 17;
      outerBlob.setAttribute(
        "d",
        buildSmoothLiquidPath(phase, smoothedRatio, outerR, 1.0),
      );
      innerBlob.setAttribute(
        "d",
        buildSmoothLiquidPath(phase * 1.15 + 1.4, smoothedRatio, innerR, 0.78),
      );

      if (outerCaliper) {
        outerCaliper.style.transform = `rotate(${(phase * 18).toFixed(2)}deg)`;
      }
      if (innerCaliper) {
        innerCaliper.style.transform = `rotate(${(-phase * 26).toFixed(2)}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isCrushing]);

  // Interactive 2D magnetic iron-filing needle lattice reacting to cursor & center seed dipole
  useEffect(() => {
    const canvas = magCanvasRef.current;
    if (!canvas || typeof window === "undefined" || isCrushing) {
      return;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(1.5, window.devicePixelRatio || 1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };
    resize();

    let ptrX = width * 0.5;
    let ptrY = height * 0.48;
    let ptrActive = 0;

    const handleMove = (event: PointerEvent) => {
      ptrX = event.clientX;
      ptrY = event.clientY;
      ptrActive = 1;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handleMove, { passive: true });

    let rafId = 0;
    let time = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      time += dt;
      ptrActive *= Math.exp(-0.9 * dt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.48;
      const spacing = width < 768 ? 52 : 48;
      const progressBoost = 0.45 + (progressRef.current / 100) * 0.55;

      ctx.lineWidth = 1;
      for (let gx = spacing * 0.5; gx < width; gx += spacing) {
        for (let gy = spacing * 0.5; gy < height; gy += spacing) {
          // Dipole field vector toward central seed (with slight vertical dipole moment m = (0, 1))
          const dxC = gx - cx;
          const dyC = gy - cy;
          const distC2 = dxC * dxC + dyC * dyC + 2400;
          const distC = Math.sqrt(distC2);

          // Leave crisp clean space right underneath the central SVG seed
          if (distC < 126) {
            continue;
          }

          // Vertical magnetic dipole field lines B(r) = 3(m·r̂)r̂ - m
          const rHatX = dxC / distC;
          const rHatY = dyC / distC;
          const mDotR = rHatY;
          let bx = 3 * mDotR * rHatX;
          let by = 3 * mDotR * rHatY - 1;

          // Blend live cursor monopole/dipole distortion
          const dxP = gx - ptrX;
          const dyP = gy - ptrY;
          const distP = Math.sqrt(dxP * dxP + dyP * dyP + 400);
          const cursorPull =
            ptrActive > 0.02 ? (ptrActive * 170) / (distP + 75) : 0;
          bx += (-dxP / distP) * cursorPull * 2.1;
          by += (-dyP / distP) * cursorPull * 2.1;

          // Gentle traveling field wave
          const wave = Math.sin(distC * 0.022 - time * 2.1) * 0.14;
          const angle = Math.atan2(by, bx) + wave;

          const nearCenter = Math.max(0, 1 - distC / (Math.min(width, height) * 0.55));
          const nearCursor = Math.max(0, 1 - distP / 240) * ptrActive;
          const intensity = (0.14 + nearCenter * 0.34 + nearCursor * 0.55) * progressBoost;

          const halfLen = 4.5 + nearCursor * 5.2 + nearCenter * 2.5;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);

          ctx.strokeStyle =
            nearCursor > 0.28 || nearCenter > 0.58
              ? `rgba(66, 201, 232, ${Math.min(0.75, intensity).toFixed(2)})`
              : `rgba(148, 130, 232, ${Math.min(0.42, intensity * 0.72).toFixed(2)})`;

          ctx.beginPath();
          ctx.moveTo(gx - cosA * halfLen, gy - sinA * halfLen);
          ctx.lineTo(gx + cosA * halfLen, gy + sinA * halfLen);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handleMove);
    };
  }, [isCrushing]);

  const dashOffset = DIAL_CIRCUMFERENCE * (1 - normalizedProgress / 100);
  const formattedPct = String(normalizedProgress).padStart(2, "0");
  const activeNodes = Math.round((normalizedProgress / 100) * 6400);
  const resonantHz = (38 + (normalizedProgress / 100) * 24).toFixed(1);

  return (
    <section
      ref={sectionRef}
      className="loading-screen"
      data-crushing={isCrushing ? "true" : "false"}
      data-webgl-takeover={webglTookOver ? "true" : "false"}
      aria-label="Loading The Living Void experience"
      aria-busy={!isCrushing}
    >
      <div className="loading-screen__backdrop" aria-hidden="true">
        <img
          src="/images/fallback/void-poster.webp"
          alt=""
          className="loading-screen__poster"
        />
      </div>

      <canvas
        ref={magCanvasRef}
        className="loading-magnetic-canvas"
        aria-hidden="true"
      />

      {/* Architectural 4-corner specimen telemetry HUD */}
      <div className="loading-hud loading-hud--top-left">
        <p className="loading-screen__eyebrow">SPECIMEN // LV-001</p>
        <p
          className="loading-screen__status"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="loading-hud__dot" aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      </div>

      <div className="loading-hud loading-hud--top-right" aria-hidden="true">
        <span className="loading-hud__metric">
          {String(activeNodes).padStart(4, "0")} / 6400 NODES
        </span>
        <span className="loading-hud__metric loading-hud__metric--accent">
          {resonantHz} HZ · LOCK
        </span>
      </div>

      {/* Central Morphing Ferrofluid Seed Organism */}
      <div className="loading-seed-stage" aria-hidden="true">
        <svg className="loading-seed-svg" viewBox="0 0 280 280">
          <defs>
            <radialGradient id="void-seed-fill" cx="44%" cy="38%" r="62%">
              <stop offset="0%" stopColor="#1b1834" stopOpacity="0.96" />
              <stop offset="58%" stopColor="#090814" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#040409" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="void-seed-rim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#42c9e8" />
              <stop offset="50%" stopColor="#b8a9ff" />
              <stop offset="100%" stopColor="#42c9e8" />
            </linearGradient>
          </defs>

          <circle
            className="loading-aperture-dial__track"
            cx={CX}
            cy={CY}
            r="106"
          />
          <circle
            className="loading-aperture-dial__arc"
            cx={CX}
            cy={CY}
            r="106"
            strokeDasharray={DIAL_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
          <circle
            ref={outerCaliperRef}
            className="loading-seed__caliper-outer"
            cx={CX}
            cy={CY}
            r="92"
          />
          <circle
            ref={innerCaliperRef}
            className="loading-seed__caliper-inner"
            cx={CX}
            cy={CY}
            r="74"
          />

          <path
            ref={outerBlobRef}
            className="loading-seed__blob-outer"
            fill="url(#void-seed-fill)"
            stroke="url(#void-seed-rim)"
            d="M 140 96 Q 184 96 184 140 Q 184 184 140 184 Q 96 184 96 140 Q 96 96 140 96 Z"
          />
          <path
            ref={innerBlobRef}
            className="loading-seed__blob-inner"
            d="M 140 112 Q 168 112 168 140 Q 168 168 140 168 Q 112 168 112 140 Q 112 112 140 112 Z"
          />
        </svg>
      </div>

      <div className="loading-hud loading-hud--bottom-left">
        <p className="loading-screen__title">THE LIVING VOID</p>
        <div
          className="loading-screen__track"
          role="progressbar"
          aria-label="Environment initialization"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={normalizedProgress}
        >
          <div
            className="loading-screen__fill"
            style={{
              width: `${normalizedProgress}%`,
            }}
          />
        </div>
      </div>

      {/* Monumental waterline-clipped bottom-right numeric counter */}
      <div className="loading-hud loading-hud--bottom-right" aria-hidden="true">
        <div className="loading-counter">
          <span className="loading-counter__ghost">{formattedPct}</span>
          <span
            className="loading-counter__fill"
            style={{
              clipPath: `inset(${100 - normalizedProgress}% 0 0 0)`,
            }}
          >
            {formattedPct}
          </span>
          <span className="loading-counter__unit">%</span>
        </div>
      </div>

      {isCrushing && onCrushComplete && (
        <LoadingPaperCrush
          onReadyToTakeOver={() => setWebglTookOver(true)}
          onComplete={onCrushComplete}
        />
      )}
    </section>
  );
}
