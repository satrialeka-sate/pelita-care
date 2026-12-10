import type { ReactNode } from "react";
import Link from "next/link";
import { Bus, HandHelping, HeartPulse, House, Smile, Utensils, type LucideIcon } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { formatTanggal } from "@/lib/format";
import type { Kebutuhan, RingkasanRow, SebaranTitik, Titik } from "@/lib/infografik";
import { lansiaListHref } from "@/lib/lansia-query";
import { PRIORITAS, type Prioritas } from "@/lib/options";

export type InfografikLansiaProps = {
  /** Today in Jakarta, "2026-12-08". */
  tanggal: string;
  ringkasan: RingkasanRow;
  titik: SebaranTitik;
  kebutuhan: Kebutuhan[];
};

// Literal class names so Tailwind can see them at build time.
const FILL: Record<Prioritas | "belum", string> = {
  P1: "bg-p1-fill",
  P2: "bg-p2-fill",
  P3: "bg-p3-fill",
  P4: "bg-p4-fill",
  belum: "bg-muted",
};

const LEGENDA = [
  ...PRIORITAS.map((p) => ({ key: p.value, label: `${p.value} ${p.label}` })),
  { key: "belum" as const, label: "Belum dinilai" },
];

const IKON: Record<string, LucideIcon> = {
  kesehatan: HeartPulse,
  pendampingan: HandHelping,
  pangan: Utensils,
  sosial: Smile,
  transportasi: Bus,
  rumah: House,
};

const ANGKA = "text-[40px] leading-[48px] font-bold";

/**
 * Infografik Data Lansia (PRD Revisi 1 §7): one card per everyday question,
 * every colour with a written label, no pie charts, no text under 14 px.
 */
export function InfografikLansia({ tanggal, ringkasan, titik, kebutuhan }: InfografikLansiaProps) {
  return (
    <div className="flex flex-col gap-4 px-4">
      <p className="text-body-s text-text-2">Data per {formatTanggal(tanggal)}</p>
      {ringkasan.total === 0 ? (
        <DataKosong />
      ) : (
        <>
          <KartuAngka ringkasan={ringkasan} />
          <KartuTitik titik={titik} />
          <KartuKebutuhan kebutuhan={kebutuhan} />
        </>
      )}
    </div>
  );
}

/** Revisi 1 §7.2: no active lansia yet. */
export function DataKosong() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface p-6 text-center shadow-sm">
      <p className="text-body text-text">Belum ada data lansia.</p>
      <Link href="/database/lansia/baru" className={buttonClasses("primary")}>
        Tambah Data Lansia
      </Link>
    </div>
  );
}

/** One card answers one everyday question (Revisi 1 §7.2). */
export function Kartu({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section aria-label={judul} className="flex flex-col gap-4 rounded-3xl bg-surface p-4 shadow-sm">
      <h2 className="text-h3 text-navy">{judul}</h2>
      {children}
    </section>
  );
}

const UBIN = "flex min-w-0 flex-col gap-1 rounded-2xl bg-bg p-3";

function KartuAngka({ ringkasan }: { ringkasan: RingkasanRow }) {
  return (
    <Kartu judul="Berapa lansia yang kita layani?">
      <div className="grid grid-cols-3 gap-2">
        <Link href={lansiaListHref({})} className={cn(UBIN, "focus-visible:outline-2 focus-visible:outline-primary")}>
          <span className={cn(ANGKA, "text-navy")}>{ringkasan.total}</span>
          <span className="text-body-s text-text-2">Total lansia</span>
        </Link>
        <div className={UBIN}>
          <span className={cn(ANGKA, "text-p1")}>{ringkasan.p1 + ringkasan.p2}</span>
          <span className="text-body-s text-text-2">Perlu perhatian</span>
          <span className="text-body-s text-text">{`P1: ${ringkasan.p1} · P2: ${ringkasan.p2}`}</span>
        </div>
        <div className={UBIN}>
          <span className={cn(ANGKA, "text-navy")}>{ringkasan.tinggal_sendiri}</span>
          <span className="text-body-s text-text-2">Tinggal sendiri</span>
        </div>
      </div>
    </Kartu>
  );
}

const kunci = (t: Titik) => t ?? "belum";

function KartuTitik({ titik }: { titik: SebaranTitik }) {
  return (
    <Kartu judul="Di RT mana lansia kita?">
      <p className="text-body-s text-text-2">Satu kotak = satu lansia</p>
      <div className="flex flex-col">
        {titik.rts.map((baris) => (
          <Link
            key={baris.rt}
            href={lansiaListHref({}, { rt: baris.rt })}
            aria-label={`RT ${baris.rt}: ${baris.total} lansia`}
            className="flex min-h-12 items-center gap-3 border-b border-border/60 py-2 last:border-b-0"
          >
            <span className="w-14 shrink-0 text-body-s font-bold text-navy">RT {baris.rt}</span>
            <span className="flex min-w-0 flex-1 flex-wrap gap-1">
              {baris.titik.map((t, i) => (
                <span key={i} data-titik={kunci(t)} className={cn("size-3.5 rounded-[3px]", FILL[kunci(t)])} />
              ))}
            </span>
            <span className="shrink-0 text-body-l text-navy">{baris.total}</span>
          </Link>
        ))}
      </div>
      <ul aria-label="Keterangan warna" className="flex flex-wrap gap-x-3 gap-y-1">
        {LEGENDA.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-1.5 text-body-s text-text-2">
            <span aria-hidden className={cn("size-3.5 rounded-[3px]", FILL[key])} />
            {label}
          </li>
        ))}
      </ul>
      {titik.tanpaRt > 0 && <p className="text-body-s text-text-2">{titik.tanpaRt} lansia belum ada RT</p>}
    </Kartu>
  );
}

function KartuKebutuhan({ kebutuhan }: { kebutuhan: Kebutuhan[] }) {
  return (
    <Kartu judul="Apa yang paling dibutuhkan?">
      <ul className="flex flex-col gap-3">
        {kebutuhan.map(({ value, label, jumlah, persen }) => {
          const Ikon = IKON[value];
          return (
            <li key={value} className="flex flex-col gap-1">
              <span className="flex items-center gap-2 text-body-s text-text">
                <Ikon aria-hidden className="size-5 shrink-0 text-primary" />
                <span className="flex-1">{label}</span>
                <span className="font-bold text-navy">{jumlah}</span>
              </span>
              <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-input">
                <span data-batang className="block h-full rounded-full bg-primary" style={{ width: `${persen}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-body-s text-text-2">Satu lansia bisa punya lebih dari satu kebutuhan.</p>
    </Kartu>
  );
}
