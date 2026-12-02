import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import {
  geserHari,
  hariPendek,
  jadwalHref,
  judulBulan,
  mingguDari,
  tanggalPendek,
  type JadwalQuery,
} from "@/lib/jadwal-query";

const ARROW =
  "inline-flex size-11 items-center justify-center rounded-xl text-navy focus-visible:outline-2 focus-visible:outline-primary";

function dotClass(ada: boolean, selected: boolean): string {
  if (!ada) return "bg-transparent";
  return selected ? "bg-white" : "bg-primary";
}

/** Month title, week arrows and the Mon-Sun strip with dots on visit days (PRD 6.3). */
export function WeekStrip({ query, adaKunjungan }: { query: JadwalQuery; adaKunjungan: readonly string[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-h2 text-navy">{judulBulan(query.tanggal)}</h2>
        <div className="flex">
          <Link
            href={jadwalHref({ ...query, tanggal: geserHari(query.tanggal, -7) })}
            aria-label="Minggu sebelumnya"
            className={ARROW}
          >
            <ChevronLeft aria-hidden className="size-6" />
          </Link>
          <Link
            href={jadwalHref({ ...query, tanggal: geserHari(query.tanggal, 7) })}
            aria-label="Minggu berikutnya"
            className={ARROW}
          >
            <ChevronRight aria-hidden className="size-6" />
          </Link>
        </div>
      </div>
      <ul aria-label="Pilih hari" className="grid grid-cols-7 gap-1.5">
        {mingguDari(query.tanggal).map((tanggal) => {
          const selected = tanggal === query.tanggal;
          const ada = adaKunjungan.includes(tanggal);
          const { hari, tanggal: tgl } = hariPendek(tanggal);
          return (
            <li key={tanggal}>
              <Link
                href={jadwalHref({ tanggal, tab: "hari" })}
                aria-current={selected ? "date" : undefined}
                aria-label={ada ? `${tanggalPendek(tanggal)}, ada kunjungan` : tanggalPendek(tanggal)}
                className={cn(
                  "flex min-h-[72px] flex-col items-center justify-center gap-0.5 rounded-2xl shadow-sm",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  selected ? "bg-primary text-white" : "bg-surface text-navy",
                )}
              >
                <span className={cn("text-caption", !selected && "text-text-2")}>{hari}</span>
                <span className="text-h3">{tgl}</span>
                <span aria-hidden className={cn("size-1.5 rounded-full", dotClass(ada, selected))} />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
