import { prioritasLabel, type Prioritas } from "@/lib/options";
import { cn } from "./cn";

// Literal class names so Tailwind can see them at build time.
const STYLE: Record<Prioritas, { pill: string; dot: string }> = {
  P1: { pill: "bg-p1-bg text-p1", dot: "bg-p1-fill" },
  P2: { pill: "bg-p2-bg text-p2", dot: "bg-p2-fill" },
  P3: { pill: "bg-p3-bg text-p3", dot: "bg-p3-fill" },
  P4: { pill: "bg-p4-bg text-p4", dot: "bg-p4-fill" },
};

export function BadgePrioritas({ prioritas }: { prioritas: Prioritas }) {
  const style = STYLE[prioritas];
  return (
    <span
      data-prioritas={prioritas}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label whitespace-nowrap",
        style.pill,
      )}
    >
      <span aria-hidden data-testid="badge-dot" className={cn("size-2 rounded-full", style.dot)} />
      {prioritasLabel(prioritas)}
    </span>
  );
}
