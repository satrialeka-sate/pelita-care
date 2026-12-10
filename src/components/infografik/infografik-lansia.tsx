import type { ReactNode } from "react";
import Link from "next/link";
import { Bus, HandHelping, HeartPulse, House, Smile, Utensils, type LucideIcon } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { formatTanggal } from "@/lib/format";
import type { Bagian, Kebutuhan, RingkasanRow, SebaranRtChart } from "@/lib/infografik";
import { lansiaListHref } from "@/lib/lansia-query";
import {
  BatangRt,
  BatangTersegmen,
  DonutPrioritas,
  GrafikAtauTabel,
  KolomUsia,
  LegendaPrioritas,
  Tabel,
  TabelRt,
} from "./grafik";

export type InfografikLansiaProps = {
  /** Today in Jakarta, "2026-12-08". */
  tanggal: string;
  ringkasan: RingkasanRow;
  prioritas: Bagian[];
  sebaranRt: SebaranRtChart;
  usia: { kelompok: Bagian[]; tanpaTanggal: number };
  jenisKelamin: { bagian: Bagian[]; belum: number };
  kebutuhan: Kebutuhan[];
};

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
 * Infografik Data Lansia (PRD Revisi 1 §7, charts #133): one card per
 * everyday question, every colour with a written label and every chart with
 * a table, no text under 14 px.
 */
export function InfografikLansia({ tanggal, ringkasan, prioritas, sebaranRt, usia, jenisKelamin, kebutuhan }: InfografikLansiaProps) {
  return (
    <div className="flex flex-col gap-4 px-4">
      <p className="text-body-s text-text-2">Data per {formatTanggal(tanggal)}</p>
      {ringkasan.total === 0 ? (
        <DataKosong />
      ) : (
        <>
          <KartuAngka ringkasan={ringkasan} />
          <KartuPrioritas prioritas={prioritas} />
          <KartuRt data={sebaranRt} />
          <KartuUsia usia={usia} />
          <KartuJenisKelamin jenisKelamin={jenisKelamin} />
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

const tabelBagian = (judul: string, kolom: string, bagian: Bagian[]) => (
  <Tabel judul={judul} kolom={[kolom, "Jumlah", "Persen"]} baris={bagian.map((b) => [b.label, b.jumlah, `${b.persen}%`])} />
);

function KartuPrioritas({ prioritas }: { prioritas: Bagian[] }) {
  return (
    <Kartu judul="Seberapa mendesak keadaan mereka?">
      <GrafikAtauTabel tabel={tabelBagian("Prioritas lansia", "Prioritas", prioritas)}>
        <DonutPrioritas bagian={prioritas} />
      </GrafikAtauTabel>
    </Kartu>
  );
}

function KartuRt({ data }: { data: SebaranRtChart }) {
  return (
    <Kartu judul="Di RT mana lansia kita?">
      <GrafikAtauTabel tabel={<TabelRt data={data} />}>
        <p className="text-body-s text-text-2">Panjang batang = jumlah lansia. Ketuk RT untuk melihat daftarnya.</p>
        <BatangRt data={data} />
        <LegendaPrioritas />
      </GrafikAtauTabel>
      {data.tanpaRt > 0 && <p className="text-body-s text-text-2">{data.tanpaRt} lansia belum ada RT</p>}
    </Kartu>
  );
}

function KartuUsia({ usia }: { usia: InfografikLansiaProps["usia"] }) {
  return (
    <Kartu judul="Berapa usia mereka?">
      <GrafikAtauTabel
        tabel={<Tabel judul="Kelompok usia" kolom={["Usia", "Jumlah"]} baris={usia.kelompok.map((k) => [k.label, k.jumlah])} />}
      >
        <KolomUsia kelompok={usia.kelompok} />
      </GrafikAtauTabel>
      {usia.tanpaTanggal > 0 && <p className="text-body-s text-text-2">{usia.tanpaTanggal} lansia belum ada tanggal lahir</p>}
    </Kartu>
  );
}

function KartuJenisKelamin({ jenisKelamin }: { jenisKelamin: InfografikLansiaProps["jenisKelamin"] }) {
  return (
    <Kartu judul="Perempuan atau laki-laki?">
      <GrafikAtauTabel tabel={tabelBagian("Jenis kelamin", "Jenis kelamin", jenisKelamin.bagian)}>
        <BatangTersegmen bagian={jenisKelamin.bagian} />
      </GrafikAtauTabel>
      {jenisKelamin.belum > 0 && (
        <p className="text-body-s text-text-2">{jenisKelamin.belum} lansia belum diisi jenis kelaminnya</p>
      )}
    </Kartu>
  );
}

function KartuKebutuhan({ kebutuhan }: { kebutuhan: Kebutuhan[] }) {
  return (
    <Kartu judul="Apa yang paling dibutuhkan?">
      <GrafikAtauTabel
        tabel={<Tabel judul="Kebutuhan lansia" kolom={["Kebutuhan", "Jumlah"]} baris={kebutuhan.map((k) => [k.label, k.jumlah])} />}
      >
        <ul className="flex flex-col gap-3">
          {kebutuhan.map(({ value, label, jumlah, persen }) => {
            const Ikon = IKON[value];
            return (
              <li key={value} className="flex flex-col gap-1">
                <span className="flex items-center gap-2 text-body-s text-text">
                  <Ikon aria-hidden className="size-5 shrink-0 text-primary" />
                  {label}
                </span>
                {/* Ranked bars from one baseline, the count at the tip (dataviz). */}
                <span className="flex items-center gap-2 pr-10">
                  {persen > 0 && (
                    <span data-batang className="h-4 shrink-0 rounded-r-[4px] bg-primary" style={{ width: `${persen}%` }} />
                  )}
                  <span className="text-body-s font-bold text-navy tabular-nums">{jumlah}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </GrafikAtauTabel>
      <p className="text-body-s text-text-2">Satu lansia bisa punya lebih dari satu kebutuhan.</p>
    </Kartu>
  );
}
