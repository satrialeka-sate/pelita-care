import { BATAS_KUNJUNGAN } from "@/lib/options";

/** Colour of a wait (Revisi 1 §7.6): never visited counts as red. */
export type Lama = "merah" | "kuning" | "hijau";

export function lamaKategori(hari: number | null): Lama {
  if (hari === null || hari > BATAS_KUNJUNGAN.merah) return "merah";
  return hari >= BATAS_KUNJUNGAN.kuning ? "kuning" : "hijau";
}

/** Counts for the three summary pills. */
export function ringkasLama(rows: readonly { hari: number | null }[]): Record<Lama, number> {
  const out: Record<Lama, number> = { merah: 0, kuning: 0, hijau: 0 };
  for (const { hari } of rows) out[lamaKategori(hari)] += 1;
  return out;
}
