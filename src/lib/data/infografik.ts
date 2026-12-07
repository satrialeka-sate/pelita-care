import "server-only";
import type { KebutuhanRow, RingkasanRow, SebaranRow } from "@/lib/infografik";
import type { Db } from "@/lib/supabase/server";
import { failIf } from "./errors";

export type InfografikLansiaData = { ringkasan: RingkasanRow; sebaran: SebaranRow[]; kebutuhan: KebutuhanRow[] };

const GAGAL = "Data infografik tidak dapat dimuat.";

/** Counts for cards A–C, from aggregate views only: no personal data is read (Revisi 1 §7.2). */
export async function getInfografikLansia(db: Db): Promise<InfografikLansiaData> {
  const [ringkasan, sebaran, kebutuhan] = await Promise.all([
    db.from("v_ringkasan_lansia").select("total, p1, p2, tinggal_sendiri").single(),
    db.from("v_sebaran_rt").select("rt, prioritas, jumlah"),
    db.from("v_kebutuhan").select("kebutuhan, jumlah"),
  ]);
  failIf(ringkasan.error, GAGAL);
  failIf(sebaran.error, GAGAL);
  failIf(kebutuhan.error, GAGAL);
  return {
    ringkasan: ringkasan.data as RingkasanRow,
    sebaran: (sebaran.data ?? []) as SebaranRow[],
    kebutuhan: (kebutuhan.data ?? []) as KebutuhanRow[],
  };
}
