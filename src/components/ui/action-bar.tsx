import type { ReactNode } from "react";

/**
 * White bar stuck to the bottom of forms with Kembali + Lanjut/Simpan.
 * `above` adds a row on top, e.g. the Simpan Sekarang text button (Revisi 1 §5.4).
 */
export function ActionBar({ children, above }: { children: ReactNode; above?: ReactNode }) {
  return (
    <div
      data-testid="action-bar"
      className="sticky bottom-0 mt-auto flex flex-col gap-1 bg-surface px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] shadow-nav"
    >
      {above}
      <div className="flex gap-3 [&>*]:flex-1">{children}</div>
    </div>
  );
}
