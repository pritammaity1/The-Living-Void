import type { ButtonHTMLAttributes, ReactNode } from "react";

import { LoaderCircle, type LucideIcon } from "lucide-react";

type PrimaryButtonVariant = "primary" | "secondary" | "outline";
type PrimaryButtonSize = "sm" | "md" | "lg";
type IconPosition = "start" | "end";

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: LucideIcon;
  iconPosition?: IconPosition;
  variant?: PrimaryButtonVariant;
  size?: PrimaryButtonSize;
  isLoading?: boolean;
  loadingText?: string;
}

export function PrimaryButton({
  children,
  icon: Icon,
  iconPosition = "end",
  variant = "primary",
  size = "md",
  isLoading = false,
  loadingText,
  disabled = false,
  className = "",
  type = "button",
  ...buttonProps
}: PrimaryButtonProps) {
  const iconSize = {
    sm: 15,
    md: 18,
    lg: 20,
  }[size];

  const classes = [
    "primary-button",
    `primary-button--${variant}`,
    `primary-button--${size}`,
    isLoading ? "primary-button--loading" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const buttonIcon = isLoading ? (
    <LoaderCircle
      size={iconSize}
      className="primary-button__spinner"
      aria-hidden="true"
    />
  ) : Icon ? (
    <Icon size={iconSize} strokeWidth={1.8} aria-hidden="true" />
  ) : null;

  return (
    <button
      {...buttonProps}
      type={type}
      className={classes}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
    >
      {iconPosition === "start" && buttonIcon}

      <span className="primary-button__label">
        {isLoading ? (loadingText ?? children) : children}
      </span>

      {iconPosition === "end" && buttonIcon}
    </button>
  );
}
