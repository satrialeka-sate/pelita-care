import type { ReactNode } from "react";

/** White bar stuck to the bottom of forms with Kembali + Lanjut/Simpan. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div
      data-testid="action-bar"
      className="sticky bottom-0 mt-auto flex gap-3 bg-surface px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-nav [&>*]:flex-1"
    >
      {children}
    </div>
  );
}
