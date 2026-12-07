import type { ComponentProps } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "soft" | "call" | "visit";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white shadow-primary",
  secondary: "border border-border bg-surface text-text",
  danger: "bg-danger text-white",
  ghost: "bg-transparent text-primary",
  soft: "bg-primary-soft text-primary",
  // Revisi 1 §4: textured gradient buttons; the texture lives in globals.css.
  call: "btn-tekstur btn-call",
  visit: "btn-tekstur btn-visit",
};

const TEKSTUR: ReadonlySet<ButtonVariant> = new Set(["call", "visit"]);

/** Class list for a button; also usable on <Link> so links look like buttons. */
export function buttonClasses(variant: ButtonVariant, fullWidth = false): string {
  const tekstur = TEKSTUR.has(variant);
  return cn(
    "inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed",
    tekstur
      ? "min-h-14 whitespace-nowrap rounded-2xl px-3 text-[17px] leading-6 font-bold transition-[transform,box-shadow] active:scale-[0.98]"
      : "min-h-[52px] rounded-[14px] px-5 text-button transition-opacity active:opacity-80 disabled:opacity-50",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    VARIANT_CLASSES[variant],
    fullWidth && "w-full",
  );
}

type ButtonProps = ComponentProps<"button"> & {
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
