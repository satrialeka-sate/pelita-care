import "server-only";
import type { Database } from "@/lib/database.types";
import { cekKelengkapan, type IsianKurang, type KelengkapanData } from "@/lib/kelengkapan";
import { PRIORITAS, type Prioritas } from "@/lib/options";
import type { Db } from "@/lib/supabase/server";
import { failIf } from "./errors";
import { FOTO_COLUMNS, withFotoUrl, type WithFotoUrl } from "./foto";
import { toSearchFilter } from "./search";
import { isUuid } from "./uuid";

type LansiaView = Database["public"]["Views"]["v_lansia"]["Row"];
type KontakRow = Database["public"]["Tables"]["kontak_darurat"]["Row"];

export type StatusFilter = "aktif" | "pindah" | "meninggal" | "tidak_aktif" | "semua";

export type LansiaFilter = {
  search?: string;
  prioritas?: Prioritas;
  rt?: string;
  /** Only lansia whose nine fields are not all filled in (Revisi 1 §5.2). */
  belumLengkap?: boolean;
  /** Defaults to "aktif" (PRD 5.3: only active lansia by default). */
  status?: StatusFilter;
};

const LIST_COLUMNS = `id, kode, nama_lengkap, nama_panggilan, usia, rt, prioritas, status, data_lengkap, ${FOTO_COLUMNS}` as const;
export type LansiaListItem = WithFotoUrl<
  Pick<
    LansiaView,
    | "id" | "kode" | "nama_lengkap" | "nama_panggilan" | "usia" | "rt" | "prioritas" | "status" | "data_lengkap"
    | "foto_path" | "foto_thumb_path" | "setuju_difoto"
  >
>;

/** Lansia cards for /database/lansia: P1 -> P4, Belum dinilai, then name A-Z (rule 8.6, Revisi 1 §5.5). */
export async function getLansiaList(db: Db, filter: LansiaFilter = {}): Promise<LansiaListItem[]> {
  let query = db.from("v_lansia").select(LIST_COLUMNS);

  const status = filter.status ?? "aktif";
  if (status !== "semua") query = query.eq("status", status);
  if (filter.prioritas) query = query.eq("prioritas", filter.prioritas);
  if (filter.rt) query = query.eq("rt", filter.rt);
  if (filter.belumLengkap) query = query.eq("data_lengkap", false);
  const search = filter.search ? toSearchFilter(filter.search) : null;
  if (search) query = query.or(search);

  const { data, error } = await query
    .order("prioritas", { ascending: true, nullsFirst: false })
    .order("nama_lengkap", { ascending: true });
  failIf(error, "Data lansia tidak dapat dimuat.");
  return withFotoUrl(db, data ?? []);
}

/** Number of active lansia with incomplete data, for the "Belum lengkap" chip. */
export async function countBelumLengkap(db: Db): Promise<number> {
  const { count, error } = await db
    .from("v_lansia")
    .select("id", { count: "exact", head: true })
    .eq("status", "aktif")
    .eq("data_lengkap", false);
  failIf(error, "Jumlah lansia tidak dapat dimuat.");
  return count ?? 0;
}

/**
 * Number of active lansia per priority for the filter chips (rule 8.6).
 * Head-only exact counts return no rows, so they stay correct beyond the
 * API's 1000-row response limit.
 */
export async function countActiveByPrioritas(db: Db): Promise<Record<Prioritas, number>> {
  const results = await Promise.all(
    PRIORITAS.map(({ value }) =>
      db
        .from("lansia")
        .select("id", { count: "exact", head: true })
        .eq("status", "aktif")
        .eq("prioritas", value),
    ),
  );
  const counts = {} as Record<Prioritas, number>;
  results.forEach(({ count, error }, i) => {
    failIf(error, "Jumlah lansia tidak dapat dimuat.");
    counts[PRIORITAS[i].value] = count ?? 0;
  });
  return counts;
}

export type LansiaDetail = LansiaView & { kontak: KontakRow[]; picNama: string | null };


/** Full profile for /database/lansia/[id] (PRD 5.4), or null if not found. */
export async function getLansiaDetail(db: Db, id: string): Promise<LansiaDetail | null> {
  if (!isUuid(id)) return null;
  const message = "Detail lansia tidak dapat dimuat.";

  const profile = await db.from("v_lansia").select("*").eq("id", id).maybeSingle();
  failIf(profile.error, message);
  if (!profile.data) return null;

  const kontak = await db
    .from("kontak_darurat")
    .select("*")
    .eq("lansia_id", id)
    .order("urutan", { ascending: true });
  failIf(kontak.error, message);

  let picNama: string | null = null;
  if (profile.data.pic_relawan_id) {
    const pic = await db
      .from("relawan")
      .select("nama")
      .eq("id", profile.data.pic_relawan_id)
      .maybeSingle();
    failIf(pic.error, message);
    picNama = pic.data?.nama ?? null;
  }

  return { ...profile.data, kontak: kontak.data ?? [], picNama };
}

export type LansiaRingkasRow = {
  id: string;
  nama_lengkap: string;
  nama_panggilan: string | null;
  rt: string | null;
  rw: string;
  prioritas: string | null;
  /** Signed thumbnail URL of the newest photo (Revisi 1 §3.1). */
  foto_url: string | null;
  /** Empty fields of Revisi 1 §5.2, for the "belum lengkap" Data Tersimpan. */
  kurang: IsianKurang[];
};

const RINGKAS_COLUMNS =
  "id, nama_lengkap, nama_panggilan, rt, rw, prioritas, jenis_kelamin, tanggal_lahir, agama, alamat, " +
  `status_tinggal, tingkat_kondisi, alasan_prioritas, kontak_darurat(urutan), ${FOTO_COLUMNS}`;

/** Summary card of Data Tersimpan (PRD 5.6) and what is still missing (Revisi 1 §5.5). */
export async function getLansiaRingkas(db: Db, id: string): Promise<LansiaRingkasRow | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await db.from("v_lansia").select(RINGKAS_COLUMNS).eq("id", id).maybeSingle();
  failIf(error, "Data lansia tidak dapat dimuat.");
  if (!data) return null;
  const row = data as unknown as Omit<LansiaRingkasRow, "kurang" | "foto_url"> &
    Parameters<typeof withFotoUrl>[1][number] &
    Omit<KelengkapanData, "ada_kontak_1"> & { kontak_darurat: { urutan: number }[] | null };
  const { kurang } = cekKelengkapan({ ...row, ada_kontak_1: (row.kontak_darurat ?? []).some((k) => k.urutan === 1) });
  return {
    id: row.id,
    nama_lengkap: row.nama_lengkap,
    nama_panggilan: row.nama_panggilan,
    rt: row.rt,
    rw: row.rw,
    prioritas: row.prioritas,
    kurang,
    foto_url: (await withFotoUrl(db, [row]))[0].foto_url,
  };
}
