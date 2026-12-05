import Link from "next/link";
import { ChipCheck, chipClasses } from "@/components/ui/chip";
import { lansiaListHref, type ListFilter } from "@/lib/lansia-query";
import { PRIORITAS, type Prioritas } from "@/lib/options";

export type ChipCounts = Record<Prioritas, number> & { belum: number };

type FilterChipsProps = { filter: ListFilter; counts: ChipCounts };

/**
 * "Semua", P1-P4 and "Belum lengkap" with the number of active lansia
 * (rule 8.6, Revisi 1 §5.5). One chip at a time; RT and search are kept.
 */
export function FilterChips({ filter, counts }: FilterChipsProps) {
  const none = { prioritas: undefined, belumLengkap: undefined };
  const chips = [
    { key: "semua", label: "Semua", changes: none, selected: !filter.prioritas && !filter.belumLengkap },
    ...PRIORITAS.map((p) => ({
      key: p.value,
      label: `${p.value} (${counts[p.value]})`,
      changes: { ...none, prioritas: p.value },
      selected: filter.prioritas === p.value,
    })),
    {
      key: "belum",
      label: `Belum lengkap (${counts.belum})`,
      changes: { ...none, belumLengkap: true as const },
      selected: Boolean(filter.belumLengkap),
    },
  ];

  return (
    <>
      {chips.map(({ key, label, changes, selected }) => (
        <Link
          key={key}
          href={lansiaListHref(filter, changes)}
          aria-current={selected ? "page" : undefined}
          className={chipClasses(selected)}
        >
          {selected && <ChipCheck />}
          {label}
        </Link>
      ))}
    </>
  );
}
