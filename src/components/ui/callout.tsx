import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "./cn";

// Literal class names so Tailwind can see them at build time.
const TONE = {
  info: { box: "bg-primary-soft", icon: "text-primary", title: "text-primary" },
  warning: { box: "bg-p3-bg", icon: "text-p3", title: "text-p3" },
  danger: { box: "bg-p1-bg", icon: "text-p1", title: "text-p1" },
} as const;

/** Tinted note above a form step (Figma 1.6: info, "Bukan diagnosis medis", "Data sensitif"). */
export function Callout({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: keyof typeof TONE;
  icon: LucideIcon;
  title?: string;
  children: ReactNode;
}) {
  const style = TONE[tone];
  return (
    <div role="note" className={cn("flex items-start gap-3 rounded-2xl px-4 py-3", style.box)}>
      <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", style.icon)} />
      <div className="text-body-s text-text">
        {title && <p className={style.title}>{title}</p>}
        <p>{children}</p>
      </div>
    </div>
  );
}
