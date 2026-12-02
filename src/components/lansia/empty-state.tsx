import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

/** No lansia at all (PRD 5.3), or none matching the current filters. */
export function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-10 text-center">
      <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Users className="size-8" />
      </span>
      <p className="text-h3 text-navy">{filtered ? "Tidak ada lansia yang cocok" : "Belum ada data lansia"}</p>
      {filtered ? (
        <Link href="/database/lansia" className={buttonClasses("secondary")}>
          Hapus filter
        </Link>
      ) : (
        <Link href="/database/lansia/baru" className={buttonClasses("primary")}>
          <Plus aria-hidden className="size-5" />
          Tambah Lansia
        </Link>
      )}
    </div>
  );
}
