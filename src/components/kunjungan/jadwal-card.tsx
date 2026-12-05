import { MapPin, User } from "lucide-react";
import Link from "next/link";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { Button, buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { JadwalItem } from "@/lib/data/kunjungan";
import { formatJam, rtLabel } from "@/lib/format";
import { tanggalPendek } from "@/lib/jadwal-query";
import { JENIS_KUNJUNGAN } from "@/lib/options";

// Literal class names so Tailwind keeps them.
const STATUS = {
  belum: { label: "BELUM", className: "bg-p3-bg text-p3" },
  terlambat: { label: "TERLAMBAT", className: "bg-p1-bg text-p1" },
  selesai: { label: "SELESAI", className: "bg-success-bg text-success" },
};

const PILL = "inline-flex rounded-full px-2.5 py-1 text-label whitespace-nowrap";

/** "Terlambat" is computed when shown: still scheduled and the date has passed (PRD 6.5). */
function statusOf(item: JadwalItem, today: string) {
  if (item.status === "selesai") return STATUS.selesai;
  return item.tanggal < today ? STATUS.terlambat : STATUS.belum;
}

type JadwalCardProps = { item: JadwalItem; today: string; showTanggal?: boolean };

/** One visit in the schedule (PRD 6.3, Figma 2.2). */
export function JadwalCard({ item, today, showTanggal = false }: JadwalCardProps) {
  const selesai = item.status === "selesai";
  const status = statusOf(item, today);
  const jenis = JENIS_KUNJUNGAN.find((j) => j.value === item.jenis)?.label ?? item.jenis;
  const { lansia } = item;
  const laporanHref = `/kunjungan/${item.id}/laporan`;

  return (
    <article className="flex flex-col gap-3 rounded-3xl bg-surface p-4 shadow-sm">
      <div className="flex gap-3">
        <div className="flex w-16 shrink-0 flex-col items-center">
          {showTanggal && <span className="text-caption text-text-2">{tanggalPendek(item.tanggal)}</span>}
          <span className={cn("text-h3", selesai ? "text-text-2" : "text-primary")}>{formatJam(item.jam)}</span>
          <span className="text-caption text-text-2">WIB</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <div className="flex w-full items-start justify-between gap-2">
            <h3 className="truncate text-h3 text-navy">{lansia.nama_lengkap}</h3>
            <span className={cn(PILL, status.className)}>{status.label}</span>
          </div>
          <BadgePrioritas prioritas={lansia.prioritas} />
          <span className={cn(PILL, "bg-primary-soft text-primary uppercase")}>{jenis}</span>
          <p className="flex items-start gap-1.5 text-body-s text-text-2">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            {lansia.patokan_rumah ? `${rtLabel(lansia.rt)} · ${lansia.patokan_rumah}` : rtLabel(lansia.rt)}
          </p>
          <p className="flex items-center gap-1.5 text-body-s text-text-2">
            <User aria-hidden className="size-4 shrink-0" />
            {`Relawan: ${item.relawan.join(" & ")}`}
          </p>
        </div>
      </div>
      <div className="flex gap-3 [&>*]:flex-1">
        {selesai ? (
          <Link href={laporanHref} className={buttonClasses("secondary")}>
            Lihat Laporan
          </Link>
        ) : (
          <>
            {lansia.telepon ? (
              <a href={`tel:${lansia.telepon}`} className={buttonClasses("secondary")}>
                Telepon
              </a>
            ) : (
              // Revisi 1 §5.6: stays in place, disabled, until a contact is filled in.
              <Button variant="secondary" disabled>
                Telepon
              </Button>
            )}
            <Link href={laporanHref} className={buttonClasses("primary")}>
              Isi Laporan
            </Link>
          </>
        )}
      </div>
    </article>
  );
}
