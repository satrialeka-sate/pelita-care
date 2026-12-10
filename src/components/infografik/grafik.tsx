"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import type { Bagian, KunciPrioritas, SebaranRtChart } from "@/lib/infografik";
import { URUTAN_PRIORITAS } from "@/lib/infografik";
import { lansiaListHref } from "@/lib/lansia-query";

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

const titik = (sudut: number) => [100 + R * Math.sin(sudut), 100 - R * Math.cos(sudut)].map((v) => v.toFixed(2));

function busur(dari: number, ke: number) {
  const [x1, y1] = titik(dari);
  const [x2, y2] = titik(ke);
  return `M ${x1} ${y1} A ${R} ${R} 0 ${ke - dari > Math.PI ? 1 : 0} 1 ${x2} ${y2}`;
}

/**
 * Donut of the priority split (client request, #133): at most five slices,
 * each named in the legend with its count and share; the total in the middle.
 */
export function DonutPrioritas({ bagian }: { bagian: Bagian[] }) {
  const pola = useId();
  const [aktif, setAktif] = useState<string | null>(null);
  const total = bagian.reduce((a, b) => a + b.jumlah, 0);
  const ada = bagian.filter((b) => b.jumlah > 0);
  const warna = (key: string) => (key === "belum" ? `url(#${pola})` : WARNA_PRIORITAS[key as KunciPrioritas]);
  const pilih = bagian.find((b) => b.key === aktif);

  let mulai = 0;
  const irisan = ada.map((b) => {
    const sudut = (b.jumlah / total) * 2 * Math.PI;
    const d = busur(mulai + CELAH / 2, mulai + sudut - CELAH / 2);
    mulai += sudut;
    return { b, d };
  });
  const tebalAktif = (key: string) => (aktif === key ? TEBAL + 6 : TEBAL);

  return (
    <div className="flex flex-col gap-3">
      <svg
        role="img"
        aria-label={`Diagram lingkaran prioritas: ${ringkas(bagian)}`}
        viewBox="0 0 200 200"
        className="mx-auto w-full max-w-[220px]"
      >
        <defs>
          <pattern id={pola} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(135)">
            <rect width="6" height="6" fill="#e4e6ec" />
            <rect width="2" height="6" fill="var(--color-chart-belum)" />
          </pattern>
        </defs>
        {ada.length === 1 ? (
          <circle
            data-irisan={ada[0].key}
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke={warna(ada[0].key)}
            strokeWidth={tebalAktif(ada[0].key)}
            onClick={() => setAktif(ada[0].key)}
          />
        ) : (
          irisan.map(({ b, d }) => (
            <path
              key={b.key}
              data-irisan={b.key}
              d={d}
              fill="none"
              stroke={warna(b.key)}
              strokeWidth={tebalAktif(b.key)}
              className="cursor-pointer transition-[stroke-width]"
              onClick={() => setAktif(b.key)}
            />
          ))
        )}
        <text x="100" y="100" textAnchor="middle" fontSize="40" fontWeight="700" fill="var(--color-navy)">
          {total}
        </text>
        <text x="100" y="124" textAnchor="middle" fontSize="16" fill="var(--color-text-2)">
          lansia
        </text>
      </svg>
      <p role="status" className="min-h-6 text-center text-body-s text-text">
        {pilih ? teksBagian(pilih) : "Ketuk bagian grafik untuk melihat angkanya."}
      </p>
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

// ---------------------------------------------------------------- RT bars

/** One stacked bar per RT, the total at its tip; a row opens the filtered list. */
export function BatangRt({ data }: { data: SebaranRtChart }) {
  return (
    <div className="flex flex-col">
      {data.rts.map((baris) => (
        <Link
          key={baris.rt}
          href={lansiaListHref({}, { rt: baris.rt })}
          aria-label={`RT ${baris.rt}: ${baris.total} lansia`}
          className="flex min-h-11 items-center gap-3 border-b border-border/60 py-1 last:border-b-0 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="w-12 shrink-0 text-body-s font-bold text-navy">RT {baris.rt}</span>
          <span className="flex min-w-0 flex-1 items-center gap-2 pr-10">
            {baris.total > 0 && (
              <span data-batang className="flex h-4 shrink-0 gap-0.5 overflow-hidden rounded-r-[4px]" style={{ width: pct(baris.total, data.maks) }}>
                {baris.segmen.map((s) => (
                  <span key={s.key} data-segmen={s.key} className={cn("h-full", ISI_PRIORITAS[s.key])} style={{ width: pct(s.jumlah, baris.total) }} />
                ))}
              </span>
            )}
            <span className="shrink-0 text-body-s font-bold text-navy tabular-nums">{baris.total}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function TabelRt({ data }: { data: SebaranRtChart }) {
  return (
    <Tabel
      judul="Lansia per RT"
      kolom={["RT", "P1", "P2", "P3", "P4", "Belum", "Total"]}
      baris={data.rts.map((b) => [
        `RT ${b.rt}`,
        ...URUTAN_PRIORITAS.map(({ key }) => b.segmen.find((s) => s.key === key)?.jumlah ?? 0),
        b.total,
      ])}
    />
  );
}

/** Legend shared by the priority charts. */
export function LegendaPrioritas() {
  return (
    <ul aria-label="Keterangan warna" className="flex flex-wrap gap-x-3 gap-y-1">
      {URUTAN_PRIORITAS.map(({ key, label }) => (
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
    <div
      role="img"
      aria-label={`Kelompok usia: ${ringkas(kelompok)}`}
      className="grid grid-cols-4 pt-2"
    >
      {kelompok.map((k) => (
        <div key={k.key} className="flex flex-col items-center gap-1">
          <span className="text-body-s font-bold text-navy tabular-nums">{k.jumlah}</span>
          <div className="flex h-32 w-full items-end justify-center border-b border-border">
            <div data-kolom={k.key} className="w-6 rounded-t-[4px] bg-primary" style={{ height: `${k.persen}%` }} />
          </div>
          <span className="text-body-s text-text-2">{k.label}</span>
        </div>
      ))}
    </div>
  );
}

// --------------------------------------------------------- segmented bar

const ISI_JK: Record<string, string> = { P: "bg-chart-a", L: "bg-chart-b" };

/** One whole split into its parts at a glance, with a legend of counts and shares. */
export function BatangTersegmen({ bagian }: { bagian: Bagian[] }) {
  const total = bagian.reduce((a, b) => a + b.jumlah, 0);
  return (
    <div className="flex flex-col gap-3">
      {total > 0 && (
        <div aria-hidden className="flex h-8 gap-0.5 overflow-hidden rounded-[4px]">
          {bagian
            .filter((b) => b.jumlah > 0)
            .map((b) => (
              <span key={b.key} data-segmen={b.key} className={cn("h-full", ISI_JK[b.key])} style={{ width: `${b.persen}%` }} />
            ))}
        </div>
      )}
      <ul aria-label="Keterangan warna" className="flex flex-col gap-1">
        {bagian.map((b) => (
          <li key={b.key} className="flex min-h-8 items-center gap-2 px-2 text-body-s text-text">
            <IsiLegenda isi={ISI_JK[b.key]} bagian={b} />
          </li>
        ))}
      </ul>
    </div>
  );
}
