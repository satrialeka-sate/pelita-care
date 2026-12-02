import Link from "next/link";
import { ChipCheck, chipClasses } from "@/components/ui/chip";
import { jadwalHref, tanggalPendek, type JadwalQuery, type JadwalTab } from "@/lib/jadwal-query";

type JadwalTabsProps = { query: JadwalQuery; today: string; counts: { hari: number; terlambat: number } };

/** Tab chips (PRD 6.3). The day tab reads "Hari ini" on today, otherwise the chosen date. */
export function JadwalTabs({ query, today, counts }: JadwalTabsProps) {
  const hari = query.tanggal === today ? "Hari ini" : tanggalPendek(query.tanggal);
  const tabs: Array<{ tab: JadwalTab; label: string }> = [
    { tab: "hari", label: `${hari} (${counts.hari})` },
    { tab: "akan_datang", label: "Akan datang" },
    { tab: "selesai", label: "Selesai" },
    { tab: "terlambat", label: `Terlambat (${counts.terlambat})` },
  ];
  return (
    <nav aria-label="Tab jadwal" className="flex flex-wrap gap-2">
      {tabs.map(({ tab, label }) => {
        const selected = query.tab === tab;
        return (
          <Link
            key={tab}
            href={jadwalHref({ tanggal: query.tanggal, tab })}
            aria-current={selected ? "page" : undefined}
            className={chipClasses(selected)}
          >
            {selected && <ChipCheck />}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
