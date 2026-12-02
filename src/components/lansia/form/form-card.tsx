import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** White card grouping fields; with a title it becomes a labelled group (e.g. "Kontak Darurat 1"). */
export function FormCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon?: LucideIcon;
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <div
      role={title ? "group" : undefined}
      aria-labelledby={title ? headingId : undefined}
      className="flex flex-col gap-4 rounded-3xl bg-surface p-4 shadow-sm"
    >
      {title && (
        <div className="flex items-center gap-3">
          {Icon && (
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon className="size-6" />
            </span>
          )}
          <div>
            <h3 id={headingId} className="text-h3 text-navy">
              {title}
            </h3>
            {subtitle && <p className="text-caption text-text-2">{subtitle}</p>}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
