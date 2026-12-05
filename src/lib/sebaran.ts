import { isPrioritas, RT, type Prioritas } from "@/lib/options";

/** One row of the v_sebaran_rt view: active lansia per RT and priority (either may be empty, Revisi 1 §5.6). */
export type SebaranRow = { rt: string | null; prioritas: string | null; jumlah: number };

export type PerPrioritas = Record<Prioritas, number>;

/** "merah" at P1 ≥ 2, "oranye" at P1 = 1 (PRD 5.7). */
export type Perhatian = "merah" | "oranye" | null;

export type SebaranRt = { rt: string; total: number; counts: PerPrioritas; belumDinilai: number; perhatian: Perhatian };

/** tanpaRt: lansia not on the map; belumDinilai: lansia without priority (RW-wide). */
export type Sebaran = { rts: SebaranRt[]; total: PerPrioritas; tanpaRt: number; belumDinilai: number };

const zero = (): PerPrioritas => ({ P1: 0, P2: 0, P3: 0, P4: 0 });

function perhatian(p1: number): Perhatian {
  if (p1 >= 2) return "merah";
  if (p1 === 1) return "oranye";
  return null;
}

/** RT 01–08 cards (zero-filled, in order) and the RW totals per priority. */
export function buildSebaran(rows: readonly SebaranRow[]): Sebaran {
  const byRt = new Map<string, { counts: PerPrioritas; belumDinilai: number }>(
    RT.map(({ value }) => [value, { counts: zero(), belumDinilai: 0 }]),
  );
  const total = zero();
  let tanpaRt = 0;
  let belumDinilai = 0;
  for (const { rt, prioritas, jumlah } of rows) {
    if (rt === null) {
      tanpaRt += jumlah;
      if (prioritas === null) belumDinilai += jumlah;
      continue;
    }
    const entry = byRt.get(rt);
    if (!entry) continue;
    if (prioritas === null) {
      entry.belumDinilai += jumlah;
      belumDinilai += jumlah;
    } else if (isPrioritas(prioritas)) {
      entry.counts[prioritas] += jumlah;
      total[prioritas] += jumlah;
    }
  }
  const rts = [...byRt].map(([rt, { counts, belumDinilai: belum }]) => ({
    rt,
    total: counts.P1 + counts.P2 + counts.P3 + counts.P4 + belum,
    counts,
    belumDinilai: belum,
    perhatian: perhatian(counts.P1),
  }));
  return { rts, total, tanpaRt, belumDinilai };
}
