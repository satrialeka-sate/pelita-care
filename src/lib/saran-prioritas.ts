import type { Prioritas } from "./options";

const NEEDS = [
  "butuh_kesehatan",
  "butuh_pendampingan",
  "butuh_sosial",
  "butuh_pangan",
  "butuh_transportasi",
  "butuh_rumah",
] as const;

/** The form values the suggestion reads; age is deliberately not one (rule 8.4). */
export type SaranInput = {
  tingkat_kondisi: string;
  status_tinggal: string;
  mobilitas: string;
  kondisi_ekonomi: string;
} & Record<(typeof NEEDS)[number], boolean>;

export type Saran = { prioritas: Prioritas; alasan: string };

type Rule = { prioritas: Prioritas; alasan: string; when: (d: SaranInput) => boolean };

const sedang = (d: SaranInput) => d.tingkat_kondisi === "sedang";

/**
 * PRD 8.5 (proposed, awaiting client confirmation): checked in order and the
 * first match wins. Officers still choose the priority themselves.
 */
const RULES: readonly Rule[] = [
  { prioritas: "P1", alasan: "Tingkat kondisi berat", when: (d) => d.tingkat_kondisi === "berat" },
  {
    prioritas: "P1",
    alasan: "Tinggal sendiri dengan mobilitas terbatas",
    when: (d) => d.status_tinggal === "sendiri" && ["alat_bantu", "terbaring"].includes(d.mobilitas),
  },
  {
    prioritas: "P1",
    alasan: "Butuh pangan dan ekonomi kurang mampu",
    when: (d) => d.butuh_pangan && d.kondisi_ekonomi === "kurang_mampu",
  },
  {
    prioritas: "P2",
    alasan: "Kondisi sedang dan tinggal sendiri / bersama pasangan lansia",
    when: (d) => sedang(d) && ["sendiri", "pasangan_lansia"].includes(d.status_tinggal),
  },
  {
    prioritas: "P2",
    alasan: "Kondisi sedang dan ekonomi rentan",
    when: (d) => sedang(d) && ["rentan", "kurang_mampu"].includes(d.kondisi_ekonomi),
  },
  { prioritas: "P3", alasan: "Tingkat kondisi sedang", when: sedang },
  { prioritas: "P3", alasan: "Ada kebutuhan yang dicentang", when: (d) => NEEDS.some((need) => d[need]) },
];

const FALLBACK: Saran = { prioritas: "P4", alasan: "Kondisi stabil, pantau rutin" };

/** Revisi 1 §5.1 no. 6: null until the screening level is filled in. */
export function saranPrioritas(input: SaranInput): Saran | null {
  if (!input.tingkat_kondisi) return null;
  const rule = RULES.find((r) => r.when(input));
  return rule ? { prioritas: rule.prioritas, alasan: rule.alasan } : FALLBACK;
}
