import { Search } from "lucide-react";
import type { ListFilter } from "@/lib/lansia-query";

/**
 * Pill search box (PRD 5.3). A plain GET form (no client state), keeping
 * the current priority / RT filter as hidden fields. Note: the list is
 * streamed inside Suspense, which needs JavaScript to appear at all.
 */
export function SearchPill({ filter }: { filter: ListFilter }) {
  return (
    <form
      method="get"
      action="/database/lansia"
      role="search"
      className="flex items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-5 shadow-sm focus-within:ring-2 focus-within:ring-primary"
    >
      <input
        type="search"
        name="cari"
        aria-label="Cari lansia"
        placeholder="Cari nama, ID, atau RT"
        defaultValue={filter.search ?? ""}
        maxLength={100}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-muted"
      />
      {filter.prioritas && <input type="hidden" name="p" value={filter.prioritas} />}
      {filter.rt && <input type="hidden" name="rt" value={filter.rt} />}
      <button
        type="submit"
        aria-label="Cari"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Search aria-hidden className="size-5" />
      </button>
    </form>
  );
}
