import type { ButtonHTMLAttributes } from "react";
import { Check } from "lucide-react";
import { cn } from "./cn";

/** Pill styles shared by the toggle Chip and link chips (filters). */
export function chipClasses(selected: boolean, className?: string): string {
  return cn(
    "inline-flex min-h-12 items-center gap-1.5 rounded-full px-4 text-body-s whitespace-nowrap",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    selected ? "bg-primary text-white" : "border border-border bg-surface text-text-2",
    className,
  );
}

export function ChipCheck() {
  return <Check aria-hidden data-testid="chip-check" className="size-4" />;
}

type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  selected: boolean;
};

/** Pill toggle used for both single and multiple choice (PRD 3). */
export function Chip({ selected, className, children, ...props }: ChipProps) {
  return (
    <button type="button" aria-pressed={selected} className={chipClasses(selected, className)} {...props}>
      {selected && <ChipCheck />}
      {children}
    </button>
  );
}
