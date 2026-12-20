import type { ReactNode } from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { formatTanggal } from "@/lib/format";
import type { Bagian, KebutuhanRow, RingkasanRow, SebaranRtChart, UsiaRtChart } from "@/lib/infografik";
import { lansiaListHref } from "@/lib/lansia-query";
import {
  BatangRt,
  BatangUsiaRt,
  DonutPrioritas,
  DonutRt,
  GrafikAtauTabel,
  KebutuhanWilayah,
  KolomUsia,
  LegendaPrioritas,
  LegendaUsia,
  PieJenisKelamin,
  PiramidaUsia,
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
  usiaRt: UsiaRtChart;
  kebutuhan: KebutuhanRow[];
};

const ANGKA = "text-[40px] leading-[48px] font-bold";

/**
 * Infografik Data Lansia (PRD Revisi 1 §7, charts #133): one card per
 * everyday question, every colour with a written label and every chart with
 * a table, no text under 14 px.
 */
export function InfografikLansia(props: InfografikLansiaProps) {
  const { tanggal, ringkasan, prioritas, sebaranRt, usia, jenisKelamin, usiaRt, kebutuhan } = props;
  return (
    <div className="flex flex-col gap-4 px-4">
      <p className="text-body-s text-text-2">Data per {formatTanggal(tanggal)}</p>
      {ringkasan.total === 0 ? (
        <DataKosong />
      ) : (
        <>
          <KartuAngka total={ringkasan.total} usia={usia} jenisKelamin={jenisKelamin} />
          <KartuPrioritas prioritas={prioritas} />
          <KartuRt data={sebaranRt} />
          <KartuUsia usia={usia} usiaRt={usiaRt} />
          <Kartu judul="Apa yang paling dibutuhkan?">
            <KebutuhanWilayah rows={kebutuhan} />
            <p className="text-body-s text-text-2">Satu lansia bisa punya lebih dari satu kebutuhan.</p>
          </Kartu>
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
const JUDUL_UBIN = "text-body-s text-text-2";

/** Card A (#138): the total beside a gender pie and the age columns. */
function KartuAngka({ total, usia, jenisKelamin }: Pick<InfografikLansiaProps, "usia" | "jenisKelamin"> & { total: number }) {
  return (
    <Kartu judul="Berapa lansia yang kita layani?">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Link
          href={lansiaListHref({})}
          className={cn(UBIN, "items-center justify-center text-center focus-visible:outline-2 focus-visible:outline-primary")}
        >
          <span className={cn(ANGKA, "text-navy")}>{total}</span>
          <span className={JUDUL_UBIN}>Total lansia</span>
        </Link>
        <div className={UBIN}>
          <span className={JUDUL_UBIN}>Jenis kelamin</span>
          <PieJenisKelamin bagian={jenisKelamin.bagian} />
        </div>
        <div className={cn(UBIN, "col-span-2")}>
          <span className={JUDUL_UBIN}>Kelompok usia</span>
          <KolomUsia kelompok={usia.kelompok} />
        </div>
      </div>
      {jenisKelamin.belum > 0 && (
        <p className="text-body-s text-text-2">{jenisKelamin.belum} lansia belum diisi jenis kelaminnya</p>
      )}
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

/** #138: the donut of all lansia per RT beside the priority bars of the rated ones. */
function KartuRt({ data }: { data: SebaranRtChart }) {
  return (
    <Kartu judul="Di RT mana lansia kita?">
      <GrafikAtauTabel tabel={<TabelRt data={data} />}>
        <div className="grid gap-6 sm:grid-cols-2">
          <DonutRt data={data} />
          <div className="flex flex-col gap-3">
            <p className="text-body-s text-text-2">Prioritas lansia yang sudah dinilai. Panjang batang = jumlahnya.</p>
            <BatangRt data={data} />
            <LegendaPrioritas />
          </div>
        </div>
      </GrafikAtauTabel>
      {data.belumDinilai > 0 && (
        <p className="text-body-s text-text-2">{data.belumDinilai} lansia belum dinilai, tidak masuk grafik prioritas.</p>
      )}
      {data.tanpaRt > 0 && <p className="text-body-s text-text-2">{data.tanpaRt} lansia belum ada RT</p>}
    </Kartu>
  );
}

const KOLOM_USIA = ["60–69", "70–79", "80–89", "90+"];

/** #138: each RT split into age bands, and the RW total as a pyramid. */
function KartuUsia({ usia, usiaRt }: Pick<InfografikLansiaProps, "usia" | "usiaRt">) {
  return (
    <Kartu judul="Berapa usia mereka?">
      <GrafikAtauTabel
        tabel={
          <Tabel
            judul="Kelompok usia per RT"
            kolom={["RT", ...KOLOM_USIA]}
            baris={usiaRt.rts.map((r) => [`RT ${r.rt}`, ...r.segmen.map((s) => s.jumlah)])}
          />
        }
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-3">
            <p className="text-body-s text-text-2">Satu batang = semua lansia di RT itu. Angka = jumlah orang.</p>
            <BatangUsiaRt data={usiaRt} />
            <LegendaUsia />
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-body-s font-bold text-navy">Total RW 03</h3>
            <PiramidaUsia kelompok={usia.kelompok} />
          </div>
        </div>
      </GrafikAtauTabel>
      {usia.tanpaTanggal > 0 && <p className="text-body-s text-text-2">{usia.tanpaTanggal} lansia belum ada tanggal lahir</p>}
    </Kartu>
  );
}
