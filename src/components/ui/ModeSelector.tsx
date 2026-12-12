import { Aperture, Orbit, Waves, Zap, type LucideIcon } from "lucide-react";

export type ConvergenceMode = "organic" | "energy" | "fracture" | "spiral";

interface ModeOption {
  value: ConvergenceMode;
  label: string;
  icon: LucideIcon;
  description: string;
}

interface ModeSelectorProps {
  value: ConvergenceMode;
  onChange: (mode: ConvergenceMode) => void;
  disabled?: boolean;
}

const modes: ModeOption[] = [
  {
    value: "organic",
    label: "Organic",
    icon: Waves,
    description: "Natural fluid movement",
  },
  {
    value: "energy",
    label: "Energy",
    icon: Zap,
    description: "Intensified energy flow",
  },
  {
    value: "fracture",
    label: "Fracture",
    icon: Aperture,
    description: "Fragmented structures",
  },
  {
    value: "spiral",
    label: "Spiral",
    icon: Orbit,
    description: "Rotational particle movement",
  },
];

export function ModeSelector({
  value,
  onChange,
  disabled = false,
}: ModeSelectorProps) {
  return (
    <div
      className="mode-selector"
      role="group"
      aria-label="Choose organism behaviour mode"
    >
      {modes.map((mode) => {
        const Icon = mode.icon;
        const isActive = value === mode.value;

        return (
          <button
            key={mode.value}
            type="button"
            className="mode-selector__option"
            data-active={isActive}
            aria-pressed={isActive}
            aria-label={`${mode.label}: ${mode.description}`}
            title={mode.description}
            disabled={disabled}
            onClick={() => onChange(mode.value)}
          >
            <Icon
              className="mode-selector__icon"
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span className="mode-selector__label">{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}
