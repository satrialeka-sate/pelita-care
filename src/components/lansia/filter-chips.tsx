import Link from "next/link";
import { ChipCheck, chipClasses } from "@/components/ui/chip";
import { lansiaListHref, type ListFilter } from "@/lib/lansia-query";
import { PRIORITAS, type Prioritas } from "@/lib/options";

type FilterChipsProps = { filter: ListFilter; counts: Record<Prioritas, number> };

/** "Semua" + P1-P4 with the number of active lansia (rule 8.6). Plain links. */
export function FilterChips({ filter, counts }: FilterChipsProps) {
  const chips = [
    { key: "semua", label: "Semua", value: undefined },
    ...PRIORITAS.map((p) => ({ key: p.value, label: `${p.value} (${counts[p.value]})`, value: p.value })),
  ];

  return (
    <>
      {chips.map(({ key, label, value }) => {
        const selected = filter.prioritas === value;
        return (
          <Link
            key={key}
            href={lansiaListHref(filter, { prioritas: value })}
            aria-current={selected ? "page" : undefined}
            className={chipClasses(selected)}
          >
            {selected && <ChipCheck />}
            {label}
          </Link>
        );
      })}
    </>
  );
}
