import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import { usePerformanceStore } from "../../state/performanceStore";
import { QualitySelector, type RenderingQuality } from "../ui/QualitySelector";
import { SoundToggle } from "../ui/SoundToggle";
import { VoidTelemetryChip } from "../ui/VoidTelemetryChip";

export interface SiteHeaderProps {
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  qualityPreference?: RenderingQuality;
  onQualityChange?: (quality: RenderingQuality) => void;
}

const TIER_SHORT: Record<string, string> = {
  low: "PERF",
  medium: "BALANCED",
  high: "HIGH",
};

export function SiteHeader({
  soundEnabled = false,
  onToggleSound,
  qualityPreference = "auto",
  onQualityChange,
}: SiteHeaderProps) {
  const [sysOpen, setSysOpen] = useState(false);
  const sysRef = useRef<HTMLDivElement>(null);
  const activeTier = usePerformanceStore((state) => state.activeTier);

  useEffect(() => {
    if (!sysOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (sysRef.current && !sysRef.current.contains(event.target as Node)) {
        setSysOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSysOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [sysOpen]);

  return (
    <header className="site-header">
      <a
        href="#living-void-experience"
        className="site-header__identity"
        aria-label="The Living Void — return to beginning"
      >
        <span className="site-header__eyebrow">FIELD STUDY 001</span>

        <span className="site-header__name">THE LIVING VOID</span>
      </a>

      <div className="site-header__actions">
        {onToggleSound && (
          <div data-ui-interactive="true">
            <SoundToggle isEnabled={soundEnabled} onToggle={onToggleSound} />
          </div>
        )}

        {onQualityChange && (
          <div
            ref={sysRef}
            className="site-header__sys"
            data-ui-interactive="true"
          >
            <button
              type="button"
              className="site-header__sys-btn"
              data-open={sysOpen ? "true" : "false"}
              aria-expanded={sysOpen}
              aria-label="System quality and runtime telemetry"
              onClick={() => setSysOpen((prev) => !prev)}
            >
              <span className="site-header__status-indicator" aria-hidden="true" />
              <SlidersHorizontal size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>SYS · {TIER_SHORT[activeTier] ?? "AUTO"}</span>
            </button>

            {sysOpen && (
              <div
                className="site-header__sys-drawer"
                role="dialog"
                aria-label="Rendering quality and live diagnostics"
              >
                <div className="site-header__sys-section">
                  <span className="site-header__sys-label">RENDER TIER</span>
                  <QualitySelector
                    value={qualityPreference}
                    onChange={(nextQuality) => {
                      onQualityChange(nextQuality);
                      setSysOpen(false);
                    }}
                  />
                </div>

                <div className="site-header__sys-section">
                  <span className="site-header__sys-label">DIAGNOSTICS</span>
                  <VoidTelemetryChip />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
