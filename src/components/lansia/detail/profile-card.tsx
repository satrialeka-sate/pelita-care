import type { ReactNode } from "react";
import { CalendarPlus, Phone } from "lucide-react";
import Link from "next/link";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { Button, buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { LansiaDetail } from "@/lib/data/lansia";
import { formatTanggal, usiaLabel } from "@/lib/format";
import { fieldByColumn, optionLabel } from "@/lib/lansia-fields";

const ICON = "size-5 shrink-0";
const phone = <Phone aria-hidden className={ICON} />;

// Same labels (and legacy-value fallback) as the rest of the app.
const label = (column: "status" | "jenis_kelamin", value: string | null) =>
  value ? optionLabel(fieldByColumn(column)!, value) : "—";

/** Top card of the detail page (PRD 5.4); the photo sits left of the name (#118). */
export function ProfileCard({ lansia, hero }: { lansia: LansiaDetail; hero?: ReactNode }) {
  const kontak1 = lansia.kontak.find((k) => k.urutan === 1);
  const aktif = lansia.status === "aktif";

  return (
    <section aria-label="Profil" className="flex flex-col gap-4 rounded-3xl bg-surface p-4 shadow-sm">
      {/* #118: the photo left of the name, like a KTP. */}
      <div className="flex items-start gap-4">
        {hero}
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <h2 className="text-h2 text-navy">{lansia.nama_lengkap}</h2>
          {lansia.nama_panggilan && <p className="text-body-s text-text-2">Panggilan: {lansia.nama_panggilan}</p>}
          <BadgePrioritas prioritas={lansia.prioritas} />
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-bold uppercase",
              aktif ? "bg-success-bg text-success" : "bg-input text-text-2",
            )}
          >
            <span aria-hidden className={cn("size-2 rounded-full", aktif ? "bg-success" : "bg-muted")} />
            {label("status", lansia.status)}
          </span>
        </div>
      </div>

      <p className="text-caption text-text-2">
        {lansia.kode} · didata {formatTanggal(lansia.tanggal_pendataan)}
      </p>

      <div className="grid grid-cols-3 gap-2">
        <Tile value={usiaLabel(lansia.usia)} label="Usia" />
        <Tile value={label("jenis_kelamin", lansia.jenis_kelamin)} label="Jenis kelamin" />
        <Tile value={`${lansia.rt ?? "–"}/${lansia.rw}`} label="RT / RW" />
      </div>

      {/* Revisi 1 §4: side by side, short labels, textured. */}
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3">
          {kontak1 ? (
            <a
              href={`tel:${kontak1.no_hp}`}
              aria-label={`Telepon kontak darurat ${kontak1.nama}`}
              className={buttonClasses("call")}
            >
              {phone}
              Telepon
            </a>
          ) : (
            <Button variant="call" disabled>
              {phone}
              Telepon
            </Button>
          )}
          <Link
            href={`/kunjungan/baru?lansia=${lansia.id}`}
            aria-label={`Jadwalkan kunjungan untuk ${lansia.nama_lengkap}`}
            className={buttonClasses("visit")}
          >
            <CalendarPlus aria-hidden className={ICON} />
            Kunjungi
          </Link>
        </div>
        {!kontak1 && <p className="text-caption text-text-2">Kontak darurat belum diisi</p>}
      </div>
    </section>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl bg-bg px-3 py-2">
      <span className="truncate text-body-s font-bold text-navy">{value}</span>
      <span className="truncate text-caption text-text-2">{label}</span>
    </div>
  );
}
