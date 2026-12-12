import {
  ArrowDown,
  Hand,
  MousePointer2,
  MousePointerClick,
  ScanEye,
  type LucideIcon,
} from "lucide-react";

export type InteractionHintType =
  | "move"
  | "click"
  | "inspect"
  | "scroll"
  | "touch";

interface InteractionHintProps {
  message: string;
  type: InteractionHintType;
  className?: string;
}

const interactionIcons: Record<InteractionHintType, LucideIcon> = {
  move: MousePointer2,
  click: MousePointerClick,
  inspect: ScanEye,
  scroll: ArrowDown,
  touch: Hand,
};

export function InteractionHint({
  message,
  type,
  className = "",
}: InteractionHintProps) {
  const Icon = interactionIcons[type];

  const classes = ["interaction-hint", `interaction-hint--${type}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} data-interaction={type}>
      <span className="interaction-hint__icon" aria-hidden="true">
        <Icon size={16} strokeWidth={1.7} />
      </span>

      <span className="interaction-hint__message">{message}</span>
    </div>
  );
}
