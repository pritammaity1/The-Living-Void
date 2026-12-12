import { useEffect, useRef } from "react";

import { getLiveAudioLevels } from "../../lib/audio/AudioController";

interface SoundToggleProps {
  isEnabled: boolean;
  onToggle: () => void;
}

const WAVE_POINTS = 26;
const WAVE_WIDTH = 44;
const WAVE_CENTER_Y = 9;

function buildWavePath(
  phase: number,
  amplitude: number,
  frequency: number,
  harmonicGain = 0.35,
): string {
  let d = "";
  for (let i = 0; i <= WAVE_POINTS; i += 1) {
    const t = i / WAVE_POINTS;
    const x = t * WAVE_WIDTH;
    // Hann window envelope tapers smoothly at both ends so endpoints pin cleanly
    const envelope = Math.sin(Math.PI * t);
    const wave =
      Math.sin(t * Math.PI * 2 * frequency - phase) +
      Math.sin(t * Math.PI * 4 * frequency + phase * 1.4) * harmonicGain;
    const y = WAVE_CENTER_Y + wave * amplitude * envelope;
    d += i === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

export function SoundToggle({ isEnabled, onToggle }: SoundToggleProps) {
  const primaryPathRef = useRef<SVGPathElement>(null);
  const secondaryPathRef = useRef<SVGPathElement>(null);
  const isHoveredRef = useRef(false);

  useEffect(() => {
    const primary = primaryPathRef.current;
    const secondary = secondaryPathRef.current;
    if (!primary || !secondary || typeof window === "undefined") {
      return;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReduced) {
      primary.setAttribute("d", buildWavePath(0, isEnabled ? 3.2 : 0, 1.8));
      secondary.setAttribute("d", buildWavePath(1.1, isEnabled ? 2.1 : 0, 1.4));
      return;
    }

    let rafId = 0;
    let phase = 0;
    let smoothedAmp = isEnabled ? 3.4 : 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const audio = getLiveAudioLevels();
      const targetAmp = isEnabled
        ? 3.1 + audio.bass * 3.4 + audio.mid * 1.8 + (isHoveredRef.current ? 0.9 : 0)
        : isHoveredRef.current
          ? 1.15
          : 0.08;

      smoothedAmp += (targetAmp - smoothedAmp) * Math.min(1, dt * 10);
      phase += dt * (isEnabled ? 5.6 + audio.bass * 3.8 : isHoveredRef.current ? 4.2 : 1.4);

      primary.setAttribute(
        "d",
        buildWavePath(phase, smoothedAmp, 1.85, 0.32),
      );
      secondary.setAttribute(
        "d",
        buildWavePath(phase * 0.82 + 1.35, smoothedAmp * 0.65, 1.35, 0.22),
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isEnabled]);

  return (
    <button
      type="button"
      className="sound-toggle"
      data-enabled={isEnabled}
      data-cursor-label={isEnabled ? "MUTE" : "AUDIO ON"}
      aria-label={isEnabled ? "Disable sound" : "Enable sound"}
      aria-pressed={isEnabled}
      onClick={onToggle}
      onPointerEnter={() => {
        isHoveredRef.current = true;
      }}
      onPointerLeave={() => {
        isHoveredRef.current = false;
      }}
    >
      <svg
        className="sound-toggle__wave"
        viewBox="0 0 44 18"
        width={44}
        height={18}
        fill="none"
        aria-hidden="true"
      >
        <path
          ref={secondaryPathRef}
          className="sound-toggle__wave-secondary"
          d="M 0 9 L 44 9"
        />
        <path
          ref={primaryPathRef}
          className="sound-toggle__wave-primary"
          d="M 0 9 L 44 9"
        />
      </svg>

      <span className="sound-toggle__status">{isEnabled ? "ON" : "OFF"}</span>
    </button>
  );
}
