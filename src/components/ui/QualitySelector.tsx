import { Gauge, Laptop, Sparkles, type LucideIcon } from "lucide-react";

export type RenderingQuality = "auto" | "performance" | "high";

interface QualityOption {
  value: RenderingQuality;
  label: string;
  description: string;
  icon: LucideIcon;
}

interface QualitySelectorProps {
  value: RenderingQuality;
  onChange: (quality: RenderingQuality) => void;
  disabled?: boolean;
}

const qualityOptions: QualityOption[] = [
  {
    value: "auto",
    label: "AUTO",
    description: "Automatically adapt to device capabilities",
    icon: Laptop,
  },
  {
    value: "performance",
    label: "PERFORMANCE",
    description: "Prioritize smooth rendering",
    icon: Gauge,
  },
  {
    value: "high",
    label: "HIGH QUALITY",
    description: "Prioritize visual quality",
    icon: Sparkles,
  },
];

export function QualitySelector({
  value,
  onChange,
  disabled = false,
}: QualitySelectorProps) {
  return (
    <div
      className="quality-selector"
      role="group"
      aria-label="Rendering quality"
    >
      {qualityOptions.map((option) => {
        const Icon = option.icon;
        const isActive = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            className="quality-selector__option"
            data-active={isActive}
            aria-pressed={isActive}
            aria-label={`${option.label}: ${option.description}`}
            title={option.description}
            disabled={disabled}
            onClick={() => onChange(option.value)}
          >
            <Icon
              className="quality-selector__icon"
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span className="quality-selector__label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
