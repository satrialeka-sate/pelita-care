import type { CSSProperties } from "react";

// Average uppercase ExtraBold glyph width ≈ 0.68em; 40px = horizontal padding.
const GLYPH_EM = 68;

/**
 * Yellow title box, always one line (PRD 3). Font is 28px but shrinks with
 * the container width when the title is long, instead of wrapping/overflowing.
 */
export function TitlePill({ children }: { children: string }) {
  const divisor = Math.round(children.length * GLYPH_EM) / 100;
  return (
    <div className="@container flex w-full justify-center">
      <h1
        style={{ "--title-em": divisor } as CSSProperties}
        className="max-w-full text-[min(28px,calc((100cqw-40px)/var(--title-em)))] rounded-2xl bg-brand-yellow px-5 py-2 text-center leading-tight font-extrabold whitespace-nowrap text-brand-blue uppercase shadow-sm"
      >
        {children}
      </h1>
    </div>
  );
}
