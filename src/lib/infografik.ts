import { isPrioritas, KEBUTUHAN_LANSIA, PRIORITAS, RT, type Prioritas } from "@/lib/options";

/** One row of v_sebaran_rt: active lansia per RT and priority (either may be empty, Revisi 1 §5.6). */
export type SebaranRow = { rt: string | null; prioritas: string | null; jumlah: number };
/** v_ringkasan_lansia: card A (Revisi 1 §7.3). */
export type RingkasanRow = { total: number; p1: number; p2: number; tinggal_sendiri: number };
/** One row of v_kebutuhan_rt: active lansia per RT with a need (Revisi 1 §7.5, #138). */
export type KebutuhanRow = { rt: string | null; kebutuhan: string; jumlah: number };
/** One row of v_usia_rt: active lansia per RT and age band (#138). */
export type UsiaRtRow = { rt: string | null; kategori: string; jumlah: number };

/** One row of v_demografi_lansia (#133): age band or gender, with a count. */
export type DemografiRow = { dimensi: string; kategori: string; jumlah: number };

/** One part of a whole: a count and its share in whole percent. */
export type Bagian = { key: string; label: string; jumlah: number; persen: number };

/** Whole-percent shares that always add up to 100 (largest remainder). */
export function bagiPersen(jumlah: readonly number[]): number[] {
  const total = jumlah.reduce((a, b) => a + b, 0);
  if (total === 0) return jumlah.map(() => 0);
  const exact = jumlah.map((j) => (j * 100) / total);
  const hasil = exact.map(Math.floor);
  const sisa = 100 - hasil.reduce((a, b) => a + b, 0);
  exact
    .map((e, i) => ({ i, rem: e - Math.floor(e) }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i)
    .slice(0, sisa)
    .forEach(({ i }) => hasil[i]++);
  return hasil;
}

const withPersen = (parts: Omit<Bagian, "persen">[]): Bagian[] => {
  const persen = bagiPersen(parts.map((p) => p.jumlah));
  return parts.map((p, i) => ({ ...p, persen: persen[i] }));
};

/** Priority order of every chart: P1 → P4, then not rated. */
export type KunciPrioritas = Prioritas | "belum";
export const URUTAN_PRIORITAS: readonly { key: KunciPrioritas; label: string }[] = [
  ...PRIORITAS.map((p) => ({ key: p.value, label: `${p.value} ${p.label}` })),
  { key: "belum", label: "Belum dinilai" },
];
function kunciOf(prioritas: string | null): KunciPrioritas | undefined {
  if (prioritas === null) return "belum";
  return isPrioritas(prioritas) ? prioritas : undefined;
}

/** Donut: the priority split of all active lansia (#133). */
export function buildPrioritas(rows: readonly SebaranRow[]): Bagian[] {
  return withPersen(
    URUTAN_PRIORITAS.map(({ key, label }) => ({
      key,
      label,
      jumlah: rows.filter((r) => kunciOf(r.prioritas) === key).reduce((a, r) => a + r.jumlah, 0),
    })),
  );
}

export type SegmenRt = { key: Prioritas; jumlah: number };
/** jumlah: every active lansia of the RT; dinilai: those with a priority, the only ones in the bars (#138). */
export type BarisRt = { rt: string; jumlah: number; dinilai: number; segmen: SegmenRt[] };
export type SebaranRtChart = { rts: BarisRt[]; maks: number; belumDinilai: number; tanpaRt: number };

const jumlahSebaran = (rows: readonly SebaranRow[], rt: string | null, key: KunciPrioritas) =>
  rows.filter((r) => r.rt === rt && kunciOf(r.prioritas) === key).reduce((a, r) => a + r.jumlah, 0);

/** Every RT: all its lansia, its rated priority segments (empty ones left out), the largest rated total (#133, #138). */
export function buildBarisRt(rows: readonly SebaranRow[]): SebaranRtChart {
  const rts = RT.map(({ value: rt }) => {
    const segmen = PRIORITAS.map(({ value: key }) => ({ key, jumlah: jumlahSebaran(rows, rt, key) })).filter((s) => s.jumlah > 0);
    const dinilai = segmen.reduce((a, s) => a + s.jumlah, 0);
    return { rt, jumlah: dinilai + jumlahSebaran(rows, rt, "belum"), dinilai, segmen };
  });
  const tanpaRt = rows.filter((r) => r.rt === null && kunciOf(r.prioritas)).reduce((a, r) => a + r.jumlah, 0);
  return {
    rts,
    maks: Math.max(0, ...rts.map((r) => r.dinilai)),
    belumDinilai: rts.reduce((a, r) => a + r.jumlah - r.dinilai, 0),
    tanpaRt,
  };
}

/** Donut: every RT with its count and share of the lansia that have an RT (#138). */
export function bagianRt(data: SebaranRtChart): Bagian[] {
  return withPersen(data.rts.map((r) => ({ key: r.rt, label: `RT ${r.rt}`, jumlah: r.jumlah })));
}

const jumlahOf = (rows: readonly DemografiRow[], dimensi: string, kategori: string) =>
  rows.find((r) => r.dimensi === dimensi && r.kategori === kategori)?.jumlah ?? 0;

const KELOMPOK_USIA = [
  { key: "60-69", label: "60–69" },
  { key: "70-79", label: "70–79" },
  { key: "80-89", label: "80–89" },
  { key: "90+", label: "90+" },
];

export type BarisUsiaRt = { rt: string; total: number; segmen: Bagian[] };
export type UsiaRtChart = { rts: BarisUsiaRt[]; tanpaTanggal: number };

/** 100% bars: every RT split into the four age bands; unknown ages and lansia without an RT left out (#138). */
export function buildUsiaRt(rows: readonly UsiaRtRow[]): UsiaRtChart {
  const rts = RT.map(({ value: rt }) => {
    const list = KELOMPOK_USIA.map((k) => ({
      ...k,
      jumlah: rows.find((r) => r.rt === rt && r.kategori === k.key)?.jumlah ?? 0,
    }));
    return { rt, total: list.reduce((a, k) => a + k.jumlah, 0), segmen: withPersen(list) };
  });
  const tanpaTanggal = rows.filter((r) => r.kategori === "belum").reduce((a, r) => a + r.jumlah, 0);
  return { rts, tanpaTanggal };
}

/** Columns: the four age bands in order, heights relative to the largest (#133). */
export function buildUsia(rows: readonly DemografiRow[]): { kelompok: Bagian[]; tanpaTanggal: number } {
  const list = KELOMPOK_USIA.map((k) => ({ ...k, jumlah: jumlahOf(rows, "usia", k.key) }));
  const max = Math.max(...list.map((k) => k.jumlah));
  return {
    kelompok: list.map((k) => ({ ...k, persen: max ? Math.round((k.jumlah / max) * 100) : 0 })),
    tanpaTanggal: jumlahOf(rows, "usia", "belum"),
  };
}

// #138: the client's words.
const JENIS_KELAMIN_CHART = [
  { key: "P", label: "Wanita" },
  { key: "L", label: "Pria" },
];

/** Segmented bar: women and men, shares of those filled in (#133). */
export function buildJenisKelamin(rows: readonly DemografiRow[]): { bagian: Bagian[]; belum: number } {
  return {
    bagian: withPersen(JENIS_KELAMIN_CHART.map((k) => ({ ...k, jumlah: jumlahOf(rows, "jenis_kelamin", k.key) }))),
    belum: jumlahOf(rows, "jenis_kelamin", "belum"),
  };
}

export type Kebutuhan = { value: string; label: string; jumlah: number; persen: number };

/**
 * Card C: the six needs of one RT, or of the whole RW when no RT is given
 * (#138), most first (ties in PRD order), bars relative to the largest.
 */
export function buildKebutuhan(rows: readonly KebutuhanRow[], rt?: string): Kebutuhan[] {
  const jumlah = (value: string) =>
    rows.filter((r) => r.kebutuhan === value && (rt === undefined || r.rt === rt)).reduce((a, r) => a + r.jumlah, 0);
  const list = KEBUTUHAN_LANSIA.map(({ value, label }) => ({ value, label, jumlah: jumlah(value) }));
  const max = Math.max(...list.map((k) => k.jumlah));
  return list
    .map((k) => ({ ...k, persen: max ? Math.round((k.jumlah / max) * 100) : 0 }))
    .sort((a, b) => b.jumlah - a.jumlah);
}
