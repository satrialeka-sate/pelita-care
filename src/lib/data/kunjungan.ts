import "server-only";
import { jadwalSchema } from "@/lib/kunjungan-schema";
import { firstErrors } from "@/lib/schema-utils";
import type { Db } from "@/lib/supabase/server";
import { DataError, failIf } from "./errors";
import { FOTO_COLUMNS, withFotoUrl } from "./foto";
import { isUuid } from "./uuid";
import type { JadwalQuery } from "@/lib/jadwal-query";
import { toSearchFilter } from "./search";

export const PILIHAN_COLUMNS = `id, kode, nama_lengkap, rt, prioritas, patokan_rumah, pic_relawan_id, ${FOTO_COLUMNS}` as const;

/** The lansia card in the schedule form (PRD 6.2). */
export type LansiaPilihan = {
  id: string;
  kode: string;
  nama_lengkap: string;
  rt: string | null;
  prioritas: string | null;
  patokan_rumah: string | null;
  pic_relawan_id: string | null;
  /** Signed thumbnail URL of the newest photo (Revisi 1 §3.1). */
  foto_url: string | null;
};

const LOAD_FAILED = "Data lansia tidak dapat dimuat.";

type PilihanRow = Omit<LansiaPilihan, "foto_url"> & Parameters<typeof withFotoUrl>[1][number];

/** Thumbnail URLs in place of the paths; consent is only needed for that. */
async function pilihan(db: Db, rows: PilihanRow[]): Promise<LansiaPilihan[]> {
  return (await withFotoUrl(db, rows)).map((row) => {
    const { id, kode, nama_lengkap, rt, prioritas, patokan_rumah, pic_relawan_id, foto_url } = row;
    return { id, kode, nama_lengkap, rt, prioritas, patokan_rumah, pic_relawan_id, foto_url };
  });
}
const SEARCH_LIMIT = 8;

/** One lansia for the form prefilled from ?lansia=<id>, or null. */
export async function getLansiaPilihan(db: Db, id: string): Promise<LansiaPilihan | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await db.from("v_lansia").select(PILIHAN_COLUMNS).eq("id", id).maybeSingle();
  failIf(error, LOAD_FAILED);
  return data ? (await pilihan(db, [data]))[0] : null;
}

/** Active lansia matching name, nickname, kode or RT: P1 first, then A-Z. */
export async function cariLansia(db: Db, text: string): Promise<LansiaPilihan[]> {
  const filter = toSearchFilter(text);
  if (!filter) return [];
  const { data, error } = await db
    .from("v_lansia")
    .select(PILIHAN_COLUMNS)
    .eq("status", "aktif")
    .or(filter)
    .order("prioritas", { ascending: true, nullsFirst: false })
    .order("nama_lengkap", { ascending: true })
    .limit(SEARCH_LIMIT);
  failIf(error, LOAD_FAILED);
  return pilihan(db, data ?? []);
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

// ------------------------------------------------ Jadwal mingguan (PRD 6.3)

export const JADWAL_COLUMNS =
  "id, tanggal, jam, jenis, status, " +
  "lansia:lansia_id(id, nama_lengkap, rt, prioritas, patokan_rumah, kontak_darurat(urutan, no_hp)), " +
  "relawan_1:relawan_1_id(nama), relawan_2:relawan_2_id(nama)";

export type JadwalItem = {
  id: string;
  tanggal: string;
  jam: string;
  jenis: string;
  status: string;
  lansia: {
    id: string;
    nama_lengkap: string;
    rt: string | null;
    prioritas: string | null;
    patokan_rumah: string | null;
    /** Emergency contact 1, for the Telepon button. */
    telepon: string | null;
  };
  relawan: string[];
};

type JadwalRow = Omit<JadwalItem, "lansia" | "relawan"> & {
  lansia: Omit<JadwalItem["lansia"], "telepon"> & { kontak_darurat: { urutan: number; no_hp: string }[] };
  relawan_1: { nama: string };
  relawan_2: { nama: string } | null;
};

const JADWAL_FAILED = "Jadwal kunjungan tidak dapat dimuat.";
const TAB_LIMIT = 50;

type Filterable<Q> = {
  eq(column: string, value: string): Q;
  neq(column: string, value: string): Q;
  gt(column: string, value: string): Q;
  lt(column: string, value: string): Q;
};

/** The filters of each tab. "Terlambat" is computed, never stored (rule 8.8). */
function filterTab<Q extends Filterable<Q>>(query: Q, { tanggal, tab }: JadwalQuery, today: string): Q {
  switch (tab) {
    case "hari":
      return query.eq("tanggal", tanggal).neq("status", "dibatalkan");
    case "akan_datang":
      return query.eq("status", "terjadwal").gt("tanggal", today);
    case "selesai":
      return query.eq("status", "selesai");
    case "terlambat":
      return query.eq("status", "terjadwal").lt("tanggal", today);
  }
}

function toItem({ lansia, relawan_1, relawan_2, ...visit }: JadwalRow): JadwalItem {
  const { kontak_darurat, ...profil } = lansia;
  return {
    ...visit,
    lansia: { ...profil, telepon: kontak_darurat.find((k) => k.urutan === 1)?.no_hp ?? null },
    relawan: [relawan_1.nama, ...(relawan_2 ? [relawan_2.nama] : [])],
  };
}

/** Cards for one tab: the chosen day by time, or up to 50 across days. */
export async function getJadwal(db: Db, query: JadwalQuery, today: string): Promise<JadwalItem[]> {
  const filtered = filterTab(db.from("kunjungan").select(JADWAL_COLUMNS), query, today);
  const latestFirst = { ascending: query.tab !== "selesai" };
  const ordered =
    query.tab === "hari"
      ? filtered.order("jam", { ascending: true })
      : filtered.order("tanggal", latestFirst).order("jam", latestFirst).limit(TAB_LIMIT);
  const { data, error } = await ordered;
  failIf(error, JADWAL_FAILED);
  return ((data ?? []) as unknown as JadwalRow[]).map(toItem);
}

/** Number of visits in a tab, without loading the rows. */
export async function countJadwal(db: Db, query: JadwalQuery, today: string): Promise<number> {
  const { count, error } = await filterTab(
    db.from("kunjungan").select("id", { count: "exact", head: true }),
    query,
    today,
  );
  failIf(error, JADWAL_FAILED);
  return count ?? 0;
}

/** Days between `dari` and `sampai` with at least one visit that is not cancelled. */
export async function getTanggalBerkunjung(db: Db, dari: string, sampai: string): Promise<string[]> {
  const { data, error } = await db
    .from("kunjungan")
    .select("tanggal")
    .gte("tanggal", dari)
    .lte("tanggal", sampai)
    .neq("status", "dibatalkan");
  failIf(error, JADWAL_FAILED);
  return [...new Set((data ?? []).map((r) => r.tanggal))];
}
