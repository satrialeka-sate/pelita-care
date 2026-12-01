import type { ReactNode } from "react";

/**
 * Yellow title box, always one line. Font shrinks on narrow screens
 * instead of wrapping (PRD 3).
 */
export function TitlePill({ children }: { children: ReactNode }) {
  return (
    <h1 className="mx-auto max-w-full rounded-2xl bg-brand-yellow px-5 py-2 text-center text-[clamp(16px,7vw,28px)] leading-tight font-extrabold whitespace-nowrap text-brand-blue uppercase shadow-sm">
      {children}
    </h1>
  );
}
