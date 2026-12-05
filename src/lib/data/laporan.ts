import "server-only";
import { randomUUID } from "node:crypto";
import { checkFoto, fotoExt } from "@/lib/foto-rules";
import { laporanSchema } from "@/lib/laporan-schema";
import { firstErrors } from "@/lib/schema-utils";
import type { Db } from "@/lib/supabase/server";
import { DataError, failIf } from "./errors";
import { FOTO_BUCKET, getFotoUrl, tambahFoto } from "./foto";
import { isUuid } from "./lansia";

export const LAPORAN_COLUMNS =
  "id, tanggal, jam, status, rencana_kegiatan, kehadiran, kondisi, kegiatan_dilakukan, tekanan_darah, " +
  "gula_darah, kebutuhan_baru, rekomendasi_prioritas, catatan_laporan, foto_lansia(path), " +
  "lansia:lansia_id(id, nama_lengkap, prioritas, setuju_difoto), relawan_1:relawan_1_id(nama), relawan_2:relawan_2_id(nama)";

/** One visit with its (draft) report, for /kunjungan/[id]/laporan (PRD 6.4). */
export type LaporanData = {
  id: string;
  tanggal: string;
  jam: string;
  status: string;
  rencana_kegiatan: string[];
  kehadiran: string | null;
  kondisi: string | null;
  kegiatan_dilakukan: string[];
  tekanan_darah: string | null;
  gula_darah: string | null;
  kebutuhan_baru: string[];
  rekomendasi_prioritas: string | null;
  catatan_laporan: string | null;
  /** 10-minute signed URL of the visit photo (gallery row with this kunjungan_id). */
  foto_url: string | null;
  lansia: {
    id: string;
    nama_lengkap: string;
    prioritas: string | null;
    setuju_difoto: boolean;
  };
  relawan: string[];
};

type LaporanRow = Omit<LaporanData, "foto_url" | "relawan"> & {
  foto_lansia: Array<{ path: string }>;
  relawan_1: { nama: string };
  relawan_2: { nama: string } | null;
};

/** The visit and its report, or null (bad id, not found, cancelled). */
export async function getLaporan(
  db: Db,
  id: string,
): Promise<LaporanData | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await db
    .from("kunjungan")
    .select(LAPORAN_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  failIf(error, "Laporan kunjungan tidak dapat dimuat.");
  const row = data as unknown as LaporanRow | null;
  if (!row || row.status === "dibatalkan") return null;
  const { foto_lansia, relawan_1, relawan_2, ...laporan } = row;
  return {
    ...laporan,
    foto_url: await getFotoUrl(db, foto_lansia[0]?.path ?? null),
    relawan: [relawan_1.nama, ...(relawan_2 ? [relawan_2.nama] : [])],
  };
}

export type SimpanLaporanResult =
  { ok: true; id: string } | { ok: false; errors: Record<string, string> };

const SUDAH_DIKIRIM = "Laporan ini sudah dikirim atau tidak ditemukan.";
const DB_MESSAGES: Record<string, string> = {
  P0002: SUDAH_DIKIRIM,
  PC001: "Laporan baru bisa dikirim mulai hari kunjungan.",
};

/**
 * Validates an untrusted report on the server and saves it with the
 * kirim_laporan database function: a draft keeps the status; sending marks
 * the visit done and updates the lansia's last visit in one transaction.
 */
export async function simpanLaporan(
  db: Db,
  id: string,
  draft: unknown,
  opts: { kirim: boolean; today: string },
): Promise<SimpanLaporanResult> {
  if (!isUuid(id)) return { ok: false, errors: { form: SUDAH_DIKIRIM } };
  const parsed = laporanSchema(opts.kirim).safeParse(draft);
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };

  const { data, error } = await db
    .rpc("kirim_laporan", {
      p_id: id,
      p_laporan: parsed.data,
      p_kirim: opts.kirim,
      p_today: opts.today,
    })
    .single();
  const known = error?.code ? DB_MESSAGES[error.code] : undefined;
  if (known) return { ok: false, errors: { form: known } };
  if (error || !data)
    throw new DataError("Laporan tidak dapat disimpan.", error?.code);
  return { ok: true, id: data.id };
}

// ------------------------------------------------ visit photo (PRD 6.4)

type Refusal = { ok: false; error: string };

const NOT_FOUND: Refusal = {
  ok: false,
  error: "Data kunjungan tidak ditemukan.",
};
const SENT: Refusal = { ok: false, error: "Laporan ini sudah dikirim." };
const NO_CONSENT: Refusal = {
  ok: false,
  error: "Foto hanya boleh diunggah bila lansia setuju difoto",
};
const UPLOAD_FAILED = "Foto gagal diunggah.";

type PhotoState = {
  status: string;
  tanggal: string;
  lansia_id: string;
  lansia: { setuju_difoto: boolean };
};

/** The visit's photo, status and consent; or a refusal. PRD 8.10: consent first. */
async function photoState(db: Db, id: string): Promise<PhotoState | Refusal> {
  const { data, error } = await db
    .from("kunjungan")
    .select("status, tanggal, lansia_id, lansia:lansia_id(setuju_difoto)")
    .eq("id", id)
    .maybeSingle();
  failIf(error, "Data foto tidak dapat dimuat.");
  const state = data as unknown as PhotoState | null;
  if (!state) return NOT_FOUND;
  if (state.status !== "terjadwal") return SENT;
  if (!state.lansia.setuju_difoto) return NO_CONSENT;
  return state;
}

const folderOf = (id: string) => `kunjungan/${id}`;

/** A one-time signed upload URL; the server picks kunjungan/<id>/<uuid>.<ext>. */
export async function mintaUploadFotoKunjungan(
  db: Db,
  id: string,
  type: string,
): Promise<{ ok: true; path: string; signedUrl: string } | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const ext = fotoExt(type);
  if (!ext) return { ok: false, error: checkFoto({ type, size: 1 }) as string };

  const state = await photoState(db, id);
  if ("ok" in state) return state;

  const path = `${folderOf(id)}/${randomUUID()}.${ext}`;
  const { data, error } = await db.storage
    .from(FOTO_BUCKET)
    .createSignedUploadUrl(path);
  if (error || !data) throw new DataError(UPLOAD_FAILED);
  return { ok: true, path, signedUrl: data.signedUrl };
}

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ISSUED_PATH = new RegExp(
  `^kunjungan/(${UUID_PART})/(${UUID_PART}\\.(?:jpg|png|webp))$`,
);

/**
 * Records an uploaded photo: an issued path for this visit that exists. It
 * joins the lansia's gallery dated on the visit, replacing the report's
 * previous photo (Revisi 1 §6.6). [OWASP A01:2021]
 */
export async function simpanFotoKunjungan(
  db: Db,
  id: string,
  path: string,
): Promise<{ ok: true } | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const match = ISSUED_PATH.exec(path);
  if (match?.[1] !== id) return { ok: false, error: "Foto tidak valid." };
  const fileName = match[2];

  const state = await photoState(db, id);
  if ("ok" in state) return state;

  const listed = await db.storage
    .from(FOTO_BUCKET)
    .list(folderOf(id), { search: fileName });
  if (listed.error || !listed.data?.some((f) => f.name === fileName))
    return { ok: false, error: UPLOAD_FAILED };

  await tambahFoto(db, {
    lansiaId: state.lansia_id,
    path,
    thumbPath: null,
    tanggal: state.tanggal,
    kunjunganId: id,
  });
  return { ok: true };
}
