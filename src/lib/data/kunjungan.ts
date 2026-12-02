import "server-only";
import { jadwalSchema } from "@/lib/kunjungan-schema";
import { firstErrors } from "@/lib/schema-utils";
import type { Db } from "@/lib/supabase/server";
import { DataError, failIf } from "./errors";
import { isUuid } from "./lansia";
import { toSearchFilter } from "./search";

export const PILIHAN_COLUMNS = "id, kode, nama_lengkap, rt, prioritas, patokan_rumah, pic_relawan_id" as const;

/** The lansia card in the schedule form (PRD 6.2). */
export type LansiaPilihan = {
  id: string;
  kode: string;
  nama_lengkap: string;
  rt: string;
  prioritas: string;
  patokan_rumah: string | null;
  pic_relawan_id: string | null;
};

const LOAD_FAILED = "Data lansia tidak dapat dimuat.";
const SEARCH_LIMIT = 8;

/** One lansia for the form prefilled from ?lansia=<id>, or null. */
export async function getLansiaPilihan(db: Db, id: string): Promise<LansiaPilihan | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await db.from("lansia").select(PILIHAN_COLUMNS).eq("id", id).maybeSingle();
  failIf(error, LOAD_FAILED);
  return data;
}

/** Active lansia matching name, nickname, kode or RT: P1 first, then A-Z. */
export async function cariLansia(db: Db, text: string): Promise<LansiaPilihan[]> {
  const filter = toSearchFilter(text);
  if (!filter) return [];
  const { data, error } = await db
    .from("lansia")
    .select(PILIHAN_COLUMNS)
    .eq("status", "aktif")
    .or(filter)
    .order("prioritas", { ascending: true })
    .order("nama_lengkap", { ascending: true })
    .limit(SEARCH_LIMIT);
  failIf(error, LOAD_FAILED);
  return data ?? [];
}

export type SimpanJadwalResult =
  | { ok: true; id: string; tanggal: string }
  | { ok: false; errors: Record<string, string> };

const FOREIGN_KEY_VIOLATION = "23503";

/** Validates an untrusted draft on the server and adds the schedule. */
export async function simpanJadwal(db: Db, draft: unknown, today: string): Promise<SimpanJadwalResult> {
  const parsed = jadwalSchema(today).safeParse(draft);
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };

  const { data, error } = await db.from("kunjungan").insert(parsed.data).select("id, tanggal").single();
  if (error?.code === FOREIGN_KEY_VIOLATION) {
    return { ok: false, errors: { form: "Lansia atau relawan tidak ditemukan." } };
  }
  if (error || !data) throw new DataError("Jadwal tidak dapat disimpan.", error?.code);
  return { ok: true, id: data.id, tanggal: data.tanggal };
}
