import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "soft";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white shadow-primary",
  secondary: "border border-border bg-surface text-text",
  danger: "bg-danger text-white",
  ghost: "bg-transparent text-primary",
  soft: "bg-primary-soft text-primary",
};

/** Class list for a button; also usable on <Link> so links look like buttons. */
export function buttonClasses(variant: ButtonVariant, fullWidth = false): string {
  return cn(
    "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] px-5 text-button",
    "transition-opacity active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    VARIANT_CLASSES[variant],
    fullWidth && "w-full",
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
};

export function Button({
  variant = "primary",
  fullWidth = false,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses(variant, fullWidth), className)}
      {...props}
    />
  );
}
