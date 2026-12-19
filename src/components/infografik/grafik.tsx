"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { Bus, ChevronDown, HandHelping, HeartPulse, House, Smile, Utensils, type LucideIcon } from "lucide-react";
import { chipClasses } from "@/components/ui/chip";
import type { Bagian, KebutuhanRow, KunciPrioritas, SebaranRtChart, UsiaRtChart } from "@/lib/infografik";
import { bagianRt, buildKebutuhan, URUTAN_PRIORITAS } from "@/lib/infografik";
import { lansiaListHref } from "@/lib/lansia-query";
import { PRIORITAS, RT } from "@/lib/options";

// Charts of the Infografik Data Lansia (#133). Every value is also in a table
// ("Lihat tabel") and in a written legend, so nothing relies on colour,
// hovering or tapping alone. No text below 14 px.

/** Literal class names so Tailwind can see them at build time. */
export const ISI_PRIORITAS: Record<KunciPrioritas, string> = {
  P1: "bg-chart-p1",
  P2: "bg-chart-p2",
  P3: "bg-chart-p3",
  P4: "bg-chart-p4",
  belum: "isi-belum",
};
const WARNA_PRIORITAS: Record<KunciPrioritas, string> = {
  P1: "var(--color-chart-p1)",
  P2: "var(--color-chart-p2)",
  P3: "var(--color-chart-p3)",
  P4: "var(--color-chart-p4)",
  belum: "var(--color-chart-belum)",
};

// Callers only draw a bar when its whole is above zero.
const pct = (n: number, d: number) => `${Math.round((n / d) * 100)}%`;
const teksBagian = (b: Bagian) => `${b.label}: ${b.jumlah} lansia (${b.persen}%)`;
/** "P1 Sangat Tinggi 3, P2 Tinggi 0": the chart in words, for screen readers. */
const ringkas = (bagian: Bagian[]) => bagian.map((b) => `${b.label} ${b.jumlah}`).join(", ");

// #135: the card flips like a real card. The first half turns it edge-on, the
// content swaps there (so its new height never shows), the second half turns
// it back to face the reader.
const PERSPEKTIF = "perspective(1200px)";
const KELUAR: Keyframe[] = [
  { transform: `${PERSPEKTIF} rotateY(0deg)` },
  { transform: `${PERSPEKTIF} rotateY(90deg) scale(0.96)` },
];
const MASUK: Keyframe[] = [
  { transform: `${PERSPEKTIF} rotateY(-90deg) scale(0.96)` },
  { transform: `${PERSPEKTIF} rotateY(0deg)` },
];

/** Shows the chart, or the same numbers as a table (dataviz: the accessible twin). Lives inside a Kartu. */
export function GrafikAtauTabel({ tabel, children }: { tabel: ReactNode; children: ReactNode }) {
  const [lihatTabel, setLihatTabel] = useState(false);
  const [berbalik, setBerbalik] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  const tukar = () => setLihatTabel((t) => !t);

  async function balik() {
    if (berbalik) return;
    const kartu = tombol.current!.closest("section")!;
    const diam =
      typeof kartu.animate !== "function" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (diam) return tukar();
    setBerbalik(true);
    await kartu.animate(KELUAR, { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)" }).finished;
    flushSync(tukar);
    await kartu.animate(MASUK, { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }).finished;
    setBerbalik(false);
  }

  return (
    <>
      {lihatTabel ? tabel : children}
      <button
        ref={tombol}
        type="button"
        onClick={balik}
        aria-disabled={berbalik || undefined}
        className="-ml-2 min-h-11 self-start rounded-xl px-2 text-body-s font-bold text-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        {lihatTabel ? "Lihat grafik" : "Lihat tabel"}
      </button>
    </>
  );
}

/** A plain table: a caption, a header row, one row per item. */
export function Tabel({ judul, kolom, baris }: { judul: string; kolom: string[]; baris: (string | number)[][] }) {
  return (
    <table className="w-full border-collapse text-left text-body-s text-text">
      <caption className="sr-only">{judul}</caption>
      <thead>
        <tr className="border-b border-border">
          {kolom.map((k, i) => (
            <th key={k} scope="col" className={cn("py-2 font-bold text-text-2", i > 0 && "text-right")}>
              {k}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {baris.map((b) => (
          <tr key={String(b[0])} className="border-b border-border/60 last:border-b-0">
            {b.map((sel, i) =>
              i === 0 ? (
                <th key={i} scope="row" className="py-2 font-normal">
                  {sel}
                </th>
              ) : (
                <td key={i} className="py-2 text-right tabular-nums">
                  {sel}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Legend row: swatch, name, then the count and share in text inks. */
function IsiLegenda({ isi, bagian }: { isi: string; bagian: Bagian }) {
  return (
    <>
      <span aria-hidden className={cn("size-3.5 shrink-0 rounded-[3px]", isi)} />
      <span className="flex-1 text-left">{bagian.label}</span>
      <span className="font-bold text-navy tabular-nums">{bagian.jumlah}</span>
      <span className="w-12 text-right text-text-2 tabular-nums">{bagian.persen}%</span>
    </>
  );
}

// ------------------------------------------------------------------ donut

const R = 78;
const TEBAL = 28;
const CELAH = 2 / R; // 2 px surface gap between slices, in radians
const R_LABEL = R + TEBAL / 2 + 14;
const MIN_LABEL = 20; // px of arc a written label needs

const titik = (sudut: number, r = R) => [100 + r * Math.sin(sudut), 100 - r * Math.cos(sudut)].map((v) => v.toFixed(2));

function busur(dari: number, ke: number) {
  const [x1, y1] = titik(dari);
  const [x2, y2] = titik(ke);
  return `M ${x1} ${y1} A ${R} ${R} 0 ${ke - dari > Math.PI ? 1 : 0} 1 ${x2} ${y2}`;
}

type CincinProps = {
  label: string;
  bagian: Bagian[];
  warna: (key: string, i: number, n: number) => string;
  aktif: string | null;
  onPilih: (key: string) => void;
  /** Write each slice's key just outside it, where it fits (#138). */
  tulisKunci?: boolean;
  defs?: ReactNode;
};

/** A ring of slices with the total in the middle; a tapped slice thickens. */
function Cincin({ label, bagian, warna, aktif, onPilih, tulisKunci, defs }: CincinProps) {
  const total = bagian.reduce((a, b) => a + b.jumlah, 0);
  const ada = bagian.filter((b) => b.jumlah > 0);
  const tebal = (key: string) => (aktif === key ? TEBAL + 6 : TEBAL);

  let mulai = 0;
  const irisan = ada.map((b) => {
    const sudut = (b.jumlah / total) * 2 * Math.PI;
    const tengah = mulai + sudut / 2;
    const d = busur(mulai + CELAH / 2, mulai + sudut - CELAH / 2);
    mulai += sudut;
    return { b, d, sudut, tengah };
  });

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={tulisKunci ? "-24 -24 248 248" : "0 0 200 200"}
      className={cn("mx-auto w-full", tulisKunci ? "max-w-[260px]" : "max-w-[220px]")}
    >
      {defs && <defs>{defs}</defs>}
      {ada.length === 1 ? (
        <circle
          data-irisan={ada[0].key}
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke={warna(ada[0].key, 0, 1)}
          strokeWidth={tebal(ada[0].key)}
          onClick={() => onPilih(ada[0].key)}
        />
      ) : (
        irisan.map(({ b, d }, i) => (
          <path
            key={b.key}
            data-irisan={b.key}
            d={d}
            fill="none"
            stroke={warna(b.key, i, ada.length)}
            strokeWidth={tebal(b.key)}
            className="cursor-pointer transition-[stroke-width]"
            onClick={() => onPilih(b.key)}
          />
        ))
      )}
      {tulisKunci &&
        irisan
          .filter(({ sudut }) => sudut * R_LABEL >= MIN_LABEL)
          .map(({ b, tengah }) => {
            const [x, y] = titik(tengah, R_LABEL);
            return (
              <text
                key={b.key}
                data-label
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="14"
                fontWeight="700"
                fill="var(--color-text-2)"
                pointerEvents="none"
              >
                {b.key}
              </text>
            );
          })}
      <text x="100" y="100" textAnchor="middle" fontSize="40" fontWeight="700" fill="var(--color-navy)">
        {total}
      </text>
      <text x="100" y="124" textAnchor="middle" fontSize="16" fill="var(--color-text-2)">
        lansia
      </text>
    </svg>
  );
}

/** "Ketuk …" until a slice is picked, then its count and share. */
function Bacaan({ pilih }: { pilih: Bagian | undefined }) {
  return (
    <p role="status" className="min-h-6 text-center text-body-s text-text">
      {pilih ? teksBagian(pilih) : "Ketuk bagian grafik untuk melihat angkanya."}
    </p>
  );
}

/**
 * Donut of the priority split (client request, #133): at most five slices,
 * each named in the legend with its count and share; the total in the middle.
 */
export function DonutPrioritas({ bagian }: { bagian: Bagian[] }) {
  const pola = useId();
  const [aktif, setAktif] = useState<string | null>(null);
  const warna = (key: string) => (key === "belum" ? `url(#${pola})` : WARNA_PRIORITAS[key as KunciPrioritas]);

  return (
    <div className="flex flex-col gap-3">
      <Cincin
        label={`Diagram lingkaran prioritas: ${ringkas(bagian)}`}
        bagian={bagian}
        warna={warna}
        aktif={aktif}
        onPilih={setAktif}
        defs={
          <pattern id={pola} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(135)">
            <rect width="6" height="6" fill="#e4e6ec" />
            <rect width="2" height="6" fill="var(--color-chart-belum)" />
          </pattern>
        }
      />
      <Bacaan pilih={bagian.find((b) => b.key === aktif)} />
      <ul aria-label="Keterangan warna" className="flex flex-col">
        {bagian.map((b) => (
          <li key={b.key}>
            <button
              type="button"
              aria-label={teksBagian(b)}
              aria-pressed={aktif === b.key}
              onClick={() => setAktif(b.key)}
              className={cn(
                "flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-body-s text-text focus-visible:outline-2 focus-visible:outline-primary",
                aktif === b.key && "bg-bg",
              )}
            >
              <IsiLegenda isi={ISI_PRIORITAS[b.key as KunciPrioritas]} bagian={b} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Neighbouring slices alternate two blue steps so each edge shows; an odd
// count gives the last slice a third step so it never matches the first.
// The written RT number, not the colour, says which RT a slice is (#138).
function warnaRt(_key: string, i: number, n: number) {
  if (n % 2 === 1 && i === n - 1) return "var(--color-chart-a-tua)";
  return i % 2 === 0 ? "var(--color-chart-a)" : "var(--color-chart-a-muda)";
}

/** Donut of lansia per RT (client request, #138); every RT listed with a link to its list. */
export function DonutRt({ data }: { data: SebaranRtChart }) {
  const [aktif, setAktif] = useState<string | null>(null);
  const bagian = bagianRt(data);
  return (
    <div className="flex flex-col gap-3">
      <Cincin
        label={`Diagram lingkaran lansia per RT: ${ringkas(bagian)}`}
        bagian={bagian}
        warna={warnaRt}
        aktif={aktif}
        onPilih={setAktif}
        tulisKunci
      />
      <Bacaan pilih={bagian.find((b) => b.key === aktif)} />
      <ul aria-label="Lansia per RT" className="grid grid-cols-2 gap-x-2 sm:grid-cols-1">
        {bagian.map((b) => (
          <li key={b.key}>
            <Link
              href={lansiaListHref({}, { rt: b.key })}
              className={cn(
                "flex min-h-11 items-center rounded-xl px-2 text-body-s text-text focus-visible:outline-2 focus-visible:outline-primary",
                aktif === b.key && "bg-bg",
              )}
            >
              {`${b.label}: ${b.jumlah} orang`}
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-body-s text-text-2">Ketuk RT untuk melihat daftarnya.</p>
    </div>
  );
}

// ---------------------------------------------------------------- RT bars

/** One stacked bar per RT of the lansia that have a priority (#138), the count at its tip. */
export function BatangRt({ data }: { data: SebaranRtChart }) {
  return (
    <div
      role="img"
      aria-label={"Prioritas per RT, hanya yang sudah dinilai: " + data.rts.map((b) => `RT ${b.rt} ${b.dinilai}`).join(", ")}
      className="flex flex-col"
    >
      {data.rts.map((baris) => (
        <div key={baris.rt} data-baris-rt={baris.rt} className="flex min-h-9 items-center gap-3 border-b border-border/60 last:border-b-0">
          <span className="w-12 shrink-0 text-body-s font-bold text-navy">RT {baris.rt}</span>
          <span className="flex min-w-0 flex-1 items-center gap-2 pr-8">
            {baris.dinilai > 0 && (
              <span data-batang className="flex h-4 shrink-0 gap-0.5 overflow-hidden rounded-r-[4px]" style={{ width: pct(baris.dinilai, data.maks) }}>
                {baris.segmen.map((s) => (
                  <span key={s.key} data-segmen={s.key} className={cn("h-full", ISI_PRIORITAS[s.key])} style={{ width: pct(s.jumlah, baris.dinilai) }} />
                ))}
              </span>
            )}
            <span className="shrink-0 text-body-s font-bold text-navy tabular-nums">{baris.dinilai}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function TabelRt({ data }: { data: SebaranRtChart }) {
  return (
    <Tabel
      judul="Lansia per RT"
      kolom={["RT", "Jumlah", "P1", "P2", "P3", "P4", "Belum"]}
      baris={data.rts.map((b) => [
        `RT ${b.rt}`,
        b.jumlah,
        ...PRIORITAS.map(({ value }) => b.segmen.find((s) => s.key === value)?.jumlah ?? 0),
        b.jumlah - b.dinilai,
      ])}
    />
  );
}

/** Legend of the RT priority bars: rated priorities only (#138). */
export function LegendaPrioritas() {
  return (
    <ul aria-label="Keterangan warna" className="flex flex-wrap gap-x-3 gap-y-1">
      {URUTAN_PRIORITAS.filter(({ key }) => key !== "belum").map(({ key, label }) => (
        <li key={key} className="flex items-center gap-1.5 text-body-s text-text-2">
          <span aria-hidden className={cn("size-3.5 rounded-[3px]", ISI_PRIORITAS[key])} />
          {label}
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------------ age columns

/** One column per age band, one hue, the count on its cap. */
export function KolomUsia({ kelompok }: { kelompok: Bagian[] }) {
  return (
    <div role="img" aria-label={`Kelompok usia: ${ringkas(kelompok)}`} className="grid grid-cols-4">
      {kelompok.map((k) => (
        <div key={k.key} className="flex flex-col items-center gap-1">
          <span className="text-body-s font-bold text-navy tabular-nums">{k.jumlah}</span>
          <div className="flex h-20 w-full items-end justify-center border-b border-border">
            <div data-kolom={k.key} className="w-5 rounded-t-[4px] bg-primary" style={{ height: `${k.persen}%` }} />
          </div>
          <span data-label-usia className="text-body-s whitespace-nowrap text-text-2">
            {k.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------- gender pie

const WARNA_JK: Record<string, string> = { P: "var(--color-chart-a)", L: "var(--color-chart-b)" };

function irisanPie(dari: number, ke: number) {
  const titikPie = (s: number) => [50 + 46 * Math.sin(s), 50 - 46 * Math.cos(s)].map((v) => v.toFixed(2));
  const [x1, y1] = titikPie(dari);
  const [x2, y2] = titikPie(ke);
  return `M 50 50 L ${x1} ${y1} A 46 46 0 ${ke - dari > Math.PI ? 1 : 0} 1 ${x2} ${y2} Z`;
}

/** Pie of women and men (client request, #138), the counts written beside it. */
export function PieJenisKelamin({ bagian }: { bagian: Bagian[] }) {
  const total = bagian.reduce((a, b) => a + b.jumlah, 0);
  const ada = bagian.filter((b) => b.jumlah > 0);
  let mulai = 0;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3">
      <svg role="img" aria-label={`Diagram lingkaran jenis kelamin: ${ringkas(bagian)}`} viewBox="0 0 100 100" className="size-20 shrink-0">
        {ada.length === 1 ? (
          <circle data-irisan={ada[0].key} cx="50" cy="50" r="46" fill={WARNA_JK[ada[0].key]} />
        ) : (
          ada.map((b) => {
            const sudut = (b.jumlah / total) * 2 * Math.PI;
            const d = irisanPie(mulai, mulai + sudut);
            mulai += sudut;
            return <path key={b.key} data-irisan={b.key} d={d} fill={WARNA_JK[b.key]} stroke="var(--color-bg)" strokeWidth="2" />;
          })
        )}
      </svg>
      <ul aria-label="Jenis kelamin" className="flex flex-col gap-1">
        {bagian.map((b) => (
          <li key={b.key} className="flex items-center gap-1.5 text-body-s whitespace-nowrap text-text">
            <span aria-hidden className="size-3 shrink-0 rounded-[3px]" style={{ background: WARNA_JK[b.key] }} />
            <span>
              {b.label}: <b className="text-navy tabular-nums">{b.jumlah}</b>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------ age bands per RT

const WARNA_USIA: Record<string, string> = {
  "60-69": "var(--color-chart-usia-1)",
  "70-79": "var(--color-chart-usia-2)",
  "80-89": "var(--color-chart-usia-3)",
  "90+": "var(--color-chart-usia-4)",
};
// Text on the segment: navy where it reads, white on the dark violet.
const TINTA_USIA: Record<string, string> = { "60-69": "text-navy", "70-79": "text-navy", "80-89": "text-navy", "90+": "text-white" };
const MIN_ANGKA = 12; // % of the bar a written count needs

/** 100% bars: each RT split into its age bands, the count on every segment wide enough (#138). */
export function BatangUsiaRt({ data }: { data: UsiaRtChart }) {
  return (
    <div
      role="img"
      aria-label={"Kelompok usia per RT: " + data.rts.map((r) => `RT ${r.rt} ${ringkas(r.segmen)}`).join("; ")}
      className="flex flex-col"
    >
      {data.rts.map((r) => (
        <div key={r.rt} data-usia-rt={r.rt} className="flex min-h-9 items-center gap-3">
          <span className="w-12 shrink-0 text-body-s font-bold text-navy">RT {r.rt}</span>
          <span className="flex h-6 min-w-0 flex-1 gap-0.5 overflow-hidden rounded-[4px]">
            {r.segmen
              .filter((s) => s.jumlah > 0)
              .map((s) => (
                <span
                  key={s.key}
                  data-segmen={s.key}
                  className={cn("flex h-full items-center justify-center text-body-s font-bold tabular-nums", TINTA_USIA[s.key])}
                  style={{ width: `${s.persen}%`, background: WARNA_USIA[s.key] }}
                >
                  {s.persen >= MIN_ANGKA ? s.jumlah : ""}
                </span>
              ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function LegendaUsia() {
  return (
    <ul aria-label="Keterangan warna" className="flex flex-wrap gap-x-3 gap-y-1">
      {Object.entries(WARNA_USIA).map(([key, warna]) => (
        <li key={key} className="flex items-center gap-1.5 text-body-s text-text-2">
          <span aria-hidden className="size-3.5 rounded-[3px]" style={{ background: warna }} />
          {`${key.replace("-", "–")} th`}
        </li>
      ))}
    </ul>
  );
}

// The pyramid is one triangle 200 wide and 160 tall, cut into four slices of the same height.
const LAPIS = 40; // height of one slice with its gap
const CELAH_LAPIS = 4; // gap between slices
const setengah = (y: number) => (100 * y) / 160;

function irisanSegitiga(i: number) {
  const atas = i * LAPIS;
  const bawah = atas + LAPIS - CELAH_LAPIS;
  const [a, b] = [setengah(atas), setengah(bawah)];
  return `${100 - a},${atas} ${100 + a},${atas} ${100 + b},${bawah} ${100 - b},${bawah}`;
}

/**
 * The RW total as a tidy triangle (#140): the oldest band on top. The slices keep one shape
 * whatever the counts, so the count is written beside each slice and the table holds the rest.
 */
export function PiramidaUsia({ kelompok }: { kelompok: Bagian[] }) {
  const atasKeBawah = [...kelompok].reverse();
  const baris = "flex h-10 items-center pb-1";
  return (
    <div
      role="img"
      aria-label={"Piramida usia RW 03: " + atasKeBawah.map((k) => `${k.label} th ${k.jumlah}`).join(", ")}
      className="flex gap-2"
    >
      <div className="flex w-20 shrink-0 flex-col">
        {atasKeBawah.map((k) => (
          <span key={k.key} className={cn(baris, "whitespace-nowrap text-body-s text-text-2")}>
            {k.label} th
          </span>
        ))}
      </div>
      <svg viewBox="0 0 200 160" preserveAspectRatio="none" aria-hidden className="h-40 min-w-0 flex-1">
        {atasKeBawah.map((k, i) => (
          <polygon key={k.key} data-piramida={k.key} points={irisanSegitiga(i)} fill={WARNA_USIA[k.key]} />
        ))}
      </svg>
      <div className="flex w-8 shrink-0 flex-col">
        {atasKeBawah.map((k) => (
          <span key={k.key} className={cn(baris, "justify-end text-body-s font-bold text-navy tabular-nums")}>
            {k.jumlah}
          </span>
        ))}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- needs

const IKON: Record<string, LucideIcon> = {
  kesehatan: HeartPulse,
  pendampingan: HandHelping,
  pangan: Utensils,
  sosial: Smile,
  transportasi: Bus,
  rumah: House,
};
const RW = "RW 03 (RT 01–10)";

/** Card C: the six needs of the whole RW or of one picked RT (#138), with its table. */
export function KebutuhanWilayah({ rows }: { rows: KebutuhanRow[] }) {
  const [rt, setRt] = useState("");
  const kebutuhan = buildKebutuhan(rows, rt || undefined);
  const wilayah = rt ? `RT ${rt}` : RW;
  return (
    <>
      <span className="relative inline-flex self-start">
        <select
          aria-label="Pilih wilayah"
          value={rt}
          onChange={(e) => setRt(e.target.value)}
          className={chipClasses(Boolean(rt), "appearance-none pr-10")}
        >
          <option value="">{RW}</option>
          {RT.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
      </span>
      <GrafikAtauTabel
        tabel={<Tabel judul={`Kebutuhan lansia ${wilayah}`} kolom={["Kebutuhan", "Jumlah"]} baris={kebutuhan.map((k) => [k.label, k.jumlah])} />}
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
                  {persen > 0 && <span data-batang className="h-4 shrink-0 rounded-r-[4px] bg-primary" style={{ width: `${persen}%` }} />}
                  <span className="text-body-s font-bold text-navy tabular-nums">{jumlah}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </GrafikAtauTabel>
    </>
  );
}
