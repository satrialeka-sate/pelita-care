import { isPrioritas, KEBUTUHAN_LANSIA, PRIORITAS, RT, type Prioritas } from "@/lib/options";

/** One row of v_sebaran_rt: active lansia per RT and priority (either may be empty, Revisi 1 §5.6). */
export type SebaranRow = { rt: string | null; prioritas: string | null; jumlah: number };
/** v_ringkasan_lansia: card A (Revisi 1 §7.3). */
export type RingkasanRow = { total: number; p1: number; p2: number; tinggal_sendiri: number };
/** One row of v_kebutuhan: card C (Revisi 1 §7.5). */
export type KebutuhanRow = { kebutuhan: string; jumlah: number };

/** A square of card B: the lansia's priority, or null when not rated yet. */
export type Titik = Prioritas | null;
export type BarisRt = { rt: string; titik: Titik[]; total: number };
export type SebaranTitik = { rts: BarisRt[]; tanpaRt: number };

const URUTAN: Titik[] = [...PRIORITAS.map((p) => p.value), null];

/** Card B: RT 01–08 always, one square per lansia ordered P1 → P4 → not rated. */
export function buildTitik(rows: readonly SebaranRow[]): SebaranTitik {
  let tanpaRt = 0;
  const rts = RT.map(({ value: rt }) => {
    const titik = URUTAN.flatMap((p) =>
      rows
        .filter((r) => r.rt === rt && r.prioritas === p)
        .flatMap((r) => Array<Titik>(r.jumlah).fill(p)),
    );
    return { rt, titik, total: titik.length };
  });
  for (const r of rows) {
    if (r.rt === null && (r.prioritas === null || isPrioritas(r.prioritas))) tanpaRt += r.jumlah;
  }
  return { rts, tanpaRt };
}

export type Kebutuhan = { value: string; label: string; jumlah: number; persen: number };

/** Card C: the six needs, most first (ties in PRD order), bars relative to the largest. */
export function buildKebutuhan(rows: readonly KebutuhanRow[]): Kebutuhan[] {
  const jumlah = (value: string) => rows.find((r) => r.kebutuhan === value)?.jumlah ?? 0;
  const list = KEBUTUHAN_LANSIA.map(({ value, label }) => ({ value, label, jumlah: jumlah(value) }));
  const max = Math.max(...list.map((k) => k.jumlah));
  return list
    .map((k) => ({ ...k, persen: max ? Math.round((k.jumlah / max) * 100) : 0 }))
    .sort((a, b) => b.jumlah - a.jumlah);
}
