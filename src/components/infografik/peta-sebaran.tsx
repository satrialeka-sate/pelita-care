import { useId } from "react";
import Link from "next/link";
import { Info, MapPin } from "lucide-react";
import { Callout } from "@/components/ui/callout";
import { cn } from "@/components/ui/cn";
import { lansiaListHref } from "@/lib/lansia-query";
import { PRIORITAS, prioritasLabel, type Prioritas } from "@/lib/options";
import type { PerPrioritas, Sebaran, SebaranRt } from "@/lib/sebaran";

// Literal class names so Tailwind can see them at build time.
const TONE: Record<Prioritas, { pill: string; fill: string; tile: string }> = {
  P1: { pill: "bg-p1-bg text-p1", fill: "bg-p1-fill", tile: "bg-p1-bg text-p1" },
  P2: { pill: "bg-p2-bg text-p2", fill: "bg-p2-fill", tile: "bg-p2-bg text-p2" },
  P3: { pill: "bg-p3-bg text-p3", fill: "bg-p3-fill", tile: "bg-p3-bg text-p3" },
  P4: { pill: "bg-p4-bg text-p4", fill: "bg-p4-fill", tile: "bg-p4-bg text-p4" },
};

const BORDER = { merah: "border-p1-fill", oranye: "border-p2-fill" } as const;

const Dot = ({ prioritas }: { prioritas: Prioritas }) => (
  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", TONE[prioritas].fill)} />
);

function StackedBar({ counts }: { counts: PerPrioritas }) {
  return (
    <div data-testid="bar" aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-border/40">
      {PRIORITAS.filter(({ value }) => counts[value] > 0).map(({ value }) => (
        <span
          key={value}
          data-prioritas={value}
          className={TONE[value].fill}
          style={{ flexGrow: counts[value], flexBasis: 0 }}
        />
      ))}
    </div>
  );
}

function RtCard({ item }: { item: SebaranRt }) {
  const alert = item.perhatian;
  return (
    <Link
      href={lansiaListHref({}, { rt: item.rt })}
      data-perhatian={alert ?? undefined}
      className={cn(
        "flex flex-col gap-2 rounded-2xl border-2 bg-surface p-3 shadow-sm",
        alert ? BORDER[alert] : "border-transparent",
      )}
    >
      <span className="flex items-center gap-1.5 text-h3 text-navy">
        <MapPin aria-hidden className={cn("size-5", alert === "merah" ? "text-p1" : "text-primary")} />
        RT {item.rt}
      </span>
      <span className="text-body-s text-text-2">{item.total} lansia</span>
      <StackedBar counts={item.counts} />
      <span className="flex flex-wrap gap-x-2 gap-y-1">
        {PRIORITAS.map(({ value }) => (
          <span
            key={value}
            role="img"
            aria-label={`${value}: ${item.counts[value]}`}
            className="flex items-center gap-1 text-caption text-text-2"
          >
            <Dot prioritas={value} />
            {item.counts[value]}
          </span>
        ))}
      </span>
      {alert === "merah" && (
        <span className="self-start rounded-full bg-p1-bg px-2 py-0.5 text-caption text-p1">Perlu perhatian</span>
      )}
    </Link>
  );
}

function TotalCard({ total }: { total: PerPrioritas }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-3xl bg-surface p-4 shadow-sm">
      <h2 id={headingId} className="text-body-s text-text-2">
        Total RW 03
      </h2>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {PRIORITAS.map(({ value }) => (
          <div
            key={value}
            role="img"
            aria-label={`${value}: ${total[value]}`}
            className={cn("flex flex-col items-center rounded-xl py-3", TONE[value].tile)}
          >
            <span className="text-h2">{total[value]}</span>
            <span className="text-caption">{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Temporary RT map of RW 03 from aggregate counts only (PRD 5.7, Figma 1.9). */
export function PetaSebaran({ data }: { data: Sebaran }) {
  return (
    <div className="flex flex-col gap-4 px-4">
      <Callout tone="warning" icon={Info} title="Tampilan sementara">
        Infografik lengkap menyusul.
      </Callout>
      <div>
        <h2 className="text-h2 text-navy">Peta Sebaran RW 03</h2>
        <p className="text-body-s text-text-2">Jumlah lansia per RT menurut prioritas.</p>
        <ul aria-label="Legenda prioritas" className="mt-2 flex flex-wrap gap-2">
          {PRIORITAS.map(({ value }) => (
            <li
              key={value}
              className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption", TONE[value].pill)}
            >
              <Dot prioritas={value} />
              {prioritasLabel(value)}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {data.rts.map((item) => (
          <RtCard key={item.rt} item={item} />
        ))}
      </div>
      <TotalCard total={data.total} />
      {(data.tanpaRt > 0 || data.belumDinilai > 0) && (
        <ul className="flex flex-col gap-1 text-body-s text-text-2">
          {data.tanpaRt > 0 && <li>{data.tanpaRt} lansia belum ada RT</li>}
          {data.belumDinilai > 0 && <li>{data.belumDinilai} lansia belum dinilai</li>}
        </ul>
      )}
    </div>
  );
}
