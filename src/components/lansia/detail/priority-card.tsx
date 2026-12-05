import { useId } from "react";
import { Clock, TriangleAlert, User } from "lucide-react";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { cn } from "@/components/ui/cn";
import type { LansiaDetail } from "@/lib/data/lansia";
import { formatTanggal } from "@/lib/format";

/** Prioritas Pelayanan card; pink for P1 (PRD 5.4). */
export function PriorityCard({ lansia }: { lansia: LansiaDetail }) {
  const headingId = useId();
  const p1 = lansia.prioritas === "P1";
  return (
    <section
      aria-labelledby={headingId}
      className={cn("flex flex-col gap-3 rounded-3xl border p-4", p1 ? "border-p1 bg-p1-bg" : "border-border bg-surface")}
    >
      <div className="flex items-start gap-2">
        <TriangleAlert aria-hidden className={cn("mt-0.5 size-5 shrink-0", p1 ? "text-p1" : "text-primary")} />
        <h2 id={headingId} className={cn("flex-1 text-h3", p1 ? "text-p1" : "text-navy")}>
          Prioritas Pelayanan
        </h2>
        <BadgePrioritas prioritas={lansia.prioritas} />
      </div>
      <div>
        <p className="text-caption font-bold text-text-2">Alasan prioritas</p>
        {lansia.alasan_prioritas ? (
          <p className="text-body text-text">{lansia.alasan_prioritas}</p>
        ) : (
          <p className="text-body text-text-2">Belum diisi</p>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <InfoTile icon={<User aria-hidden className="size-4" />} label="PIC / Relawan" value={lansia.picNama ?? "—"} />
        <InfoTile
          icon={<Clock aria-hidden className="size-4" />}
          label="Kunjungan terakhir"
          value={formatTanggal(lansia.tanggal_kunjungan_terakhir)}
        />
      </dl>
    </section>
  );
}

function InfoTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-surface px-3 py-2">
      <dt className="flex items-center gap-1 text-caption text-text-2">
        {icon}
        {label}
      </dt>
      <dd className="text-body-s font-bold text-navy">{value}</dd>
    </div>
  );
}
