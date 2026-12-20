import "server-only";
import type { DemografiRow, KebutuhanRow, RingkasanRow, SebaranRow, UsiaRtRow } from "@/lib/infografik";
import type { Prioritas } from "@/lib/options";
import type { Db } from "@/lib/supabase/server";
import { failIf } from "./errors";
import { FOTO_COLUMNS, withFotoUrl } from "./foto";

export type InfografikLansiaData = {
  ringkasan: RingkasanRow;
  sebaran: SebaranRow[];
  kebutuhan: KebutuhanRow[];
  demografi: DemografiRow[];
  usiaRt: UsiaRtRow[];
};

const GAGAL = "Data infografik tidak dapat dimuat.";

/** Counts for every card, from aggregate views only: no personal data is read (Revisi 1 §7.2). */
export async function getInfografikLansia(db: Db): Promise<InfografikLansiaData> {
  const [ringkasan, sebaran, kebutuhan, demografi, usiaRt] = await Promise.all([
    db.from("v_ringkasan_lansia").select("total, p1, p2, tinggal_sendiri").single(),
    db.from("v_sebaran_rt").select("rt, prioritas, jumlah"),
    db.from("v_kebutuhan_rt").select("rt, kebutuhan, jumlah"),
    db.from("v_demografi_lansia").select("dimensi, kategori, jumlah"),
    db.from("v_usia_rt").select("rt, kategori, jumlah"),
  ]);
  for (const r of [ringkasan, sebaran, kebutuhan, demografi, usiaRt]) failIf(r.error, GAGAL);
  return {
    ringkasan: ringkasan.data as RingkasanRow,
    sebaran: (sebaran.data ?? []) as SebaranRow[],
    kebutuhan: (kebutuhan.data ?? []) as KebutuhanRow[],
    demografi: (demografi.data ?? []) as DemografiRow[],
    usiaRt: (usiaRt.data ?? []) as UsiaRtRow[],
  };
}

/** One row of card D (Revisi 1 §7.6); hari is null when never visited. */
export type LamaKunjunganItem = {
  id: string;
  nama_lengkap: string;
  rt: string | null;
  prioritas: Prioritas | null;
  hari: number | null;
  setuju_difoto: boolean | null;
  foto_url: string | null;
};

/** Active lansia, never visited first, then the longest wait (Revisi 1 §7.6). */
export async function getLamaKunjungan(db: Db): Promise<LamaKunjunganItem[]> {
  const { data, error } = await db
    .from("v_lama_kunjungan")
    .select(`id, nama_lengkap, rt, prioritas, hari, ${FOTO_COLUMNS}`)
    .order("hari", { ascending: false, nullsFirst: true })
    .order("nama_lengkap", { ascending: true });
  failIf(error, GAGAL);
  return (await withFotoUrl(db, data ?? [])) as LamaKunjunganItem[];
}
