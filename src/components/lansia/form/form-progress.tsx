import { cn } from "@/components/ui/cn";

/** 8-segment progress line; the step number is for screen readers only (PRD 5.5). */
export function FormProgress({ step, total }: { step: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Progres pengisian"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      className="flex gap-1"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          data-testid="progress-segment"
          className={cn("h-1.5 flex-1 rounded-full", i < step ? "bg-primary" : "bg-border")}
        />
      ))}
    </div>
  );
}
