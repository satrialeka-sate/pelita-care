"use server";

import { cariLansia, simpanJadwal, type SimpanJadwalResult } from "@/lib/data/kunjungan";
import { mintaUploadFotoKunjungan, simpanFotoKunjungan, simpanLaporan } from "@/lib/data/laporan";
import { todayJakarta } from "@/lib/format";
import { getDb } from "@/lib/supabase/server";

// Arguments come from the browser and are untrusted: the data layer
// validates them before touching the database.

/** Saves a new visit schedule (PRD 6.2). */
export async function simpanJadwalAction(draft: unknown): Promise<SimpanJadwalResult> {
  return simpanJadwal(getDb(), draft, todayJakarta());
}

/** Lansia search in the schedule form. */
export async function cariLansiaAction(text: string) {
  return cariLansia(getDb(), String(text));
}

/** Simpan Draf (kirim = false) or Kirim Laporan (PRD 6.4). */
export async function simpanLaporanAction(id: string, draft: unknown, kirim: boolean) {
  return simpanLaporan(getDb(), String(id), draft, { kirim: kirim === true, today: todayJakarta() });
}

/** One-time signed upload URL for the visit photo. */
export async function mintaUploadFotoKunjunganAction(id: string, type: string) {
  return mintaUploadFotoKunjungan(getDb(), String(id), String(type));
}

/** Records an uploaded visit photo. */
export async function simpanFotoKunjunganAction(id: string, path: string) {
  return simpanFotoKunjungan(getDb(), String(id), String(path));
}
