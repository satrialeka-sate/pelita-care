import { PRIORITAS, RT, type Prioritas } from "@/lib/options";

/** One row of the v_sebaran_rt view: active lansia per RT and priority. */
export type SebaranRow = { rt: string; prioritas: Prioritas; jumlah: number };

export type PerPrioritas = Record<Prioritas, number>;

/** "merah" at P1 ≥ 2, "oranye" at P1 = 1 (PRD 5.7). */
export type Perhatian = "merah" | "oranye" | null;

export type SebaranRt = { rt: string; total: number; counts: PerPrioritas; perhatian: Perhatian };

export type Sebaran = { rts: SebaranRt[]; total: PerPrioritas };

const zero = (): PerPrioritas => ({ P1: 0, P2: 0, P3: 0, P4: 0 });
const isPrioritas = (v: string): v is Prioritas => PRIORITAS.some((p) => p.value === v);

function perhatian(p1: number): Perhatian {
  if (p1 >= 2) return "merah";
  if (p1 === 1) return "oranye";
  return null;
}

/** RT 01–08 cards (zero-filled, in order) and the RW totals per priority. */
export function buildSebaran(rows: readonly SebaranRow[]): Sebaran {
  const byRt = new Map<string, PerPrioritas>(RT.map(({ value }) => [value, zero()]));
  const total = zero();
  for (const { rt, prioritas, jumlah } of rows) {
    const counts = byRt.get(rt);
    if (!counts || !isPrioritas(prioritas)) continue;
    counts[prioritas] += jumlah;
    total[prioritas] += jumlah;
  }
  const rts = [...byRt].map(([rt, counts]) => ({
    rt,
    total: counts.P1 + counts.P2 + counts.P3 + counts.P4,
    counts,
    perhatian: perhatian(counts.P1),
  }));
  return { rts, total };
}
