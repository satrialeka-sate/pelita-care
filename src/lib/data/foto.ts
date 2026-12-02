import "server-only";
import { randomUUID } from "node:crypto";
import { checkFoto, fotoExt } from "@/lib/foto-rules";
import { tanggalFotoSchema } from "@/lib/lansia-schema";
import type { Db } from "@/lib/supabase/server";
import { DataError, failIf } from "./errors";
import { isUuid } from "./lansia";

export const FOTO_BUCKET = "foto-lansia";
/** PRD 9: photos are only reachable through a 10-minute signed URL. */
export const FOTO_URL_SECONDS = 600;

// Paths look like "<lansia-id>/<file>.jpg". Anything that could climb out of
// that layout is refused before Storage is called. [OWASP A01:2021]
const SAFE_PATH = /^(?!\/)(?!.*\.\.)[^\\]+$/;

/** Signed URL for a lansia photo, or null (no photo, bad path, or storage error). */
export async function getFotoUrl(db: Db, path: string | null): Promise<string | null> {
  if (!path || !SAFE_PATH.test(path)) return null;
  const { data, error } = await db.storage.from(FOTO_BUCKET).createSignedUrl(path, FOTO_URL_SECONDS);
  // A missing photo must not break the detail page; the error text is not logged.
  if (error || !data) return null;
  return data.signedUrl;
}

// ------------------------------------------------------------ uploads

type Refusal = { ok: false; error: string };

const NOT_FOUND: Refusal = { ok: false, error: "Data lansia tidak ditemukan." };
const NO_CONSENT: Refusal = { ok: false, error: "Foto hanya boleh diunggah bila lansia setuju difoto" };
const UPLOAD_FAILED = "Foto gagal diunggah.";

async function photoState(db: Db, id: string) {
  const { data, error } = await db.from("lansia").select("setuju_difoto, foto_path").eq("id", id).maybeSingle();
  failIf(error, "Data foto tidak dapat dimuat.");
  return data;
}

/**
 * A one-time signed upload URL for a new photo. The server picks the path
 * (<lansia-id>/<random uuid>.<ext>), so a client can neither choose nor
 * overwrite a file. PRD 8.10: only with consent to be photographed.
 */
export async function mintaUploadFoto(
  db: Db,
  id: string,
  type: string,
): Promise<{ ok: true; path: string; signedUrl: string } | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const ext = fotoExt(type);
  if (!ext) return { ok: false, error: checkFoto({ type, size: 1 }) as string };

  const state = await photoState(db, id);
  if (!state) return NOT_FOUND;
  if (!state.setuju_difoto) return NO_CONSENT;

  const path = `${id}/${randomUUID()}.${ext}`;
  const { data, error } = await db.storage.from(FOTO_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new DataError(UPLOAD_FAILED);
  return { ok: true, path, signedUrl: data.signedUrl };
}

const UUID_PART = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
/** Only a path mintaUploadFoto could have issued: <uuid>/<uuid>.<ext>. */
const ISSUED_PATH = new RegExp(`^(${UUID_PART})/(${UUID_PART}\\.(?:jpg|png|webp))$`);

/**
 * Records a photo uploaded through mintaUploadFoto: the path must be one the
 * server could have issued for this lansia, and the file must exist. The
 * previous photo is removed. [OWASP A01:2021]
 */
export async function simpanFoto(
  db: Db,
  id: string,
  path: string,
  tanggal: string,
  today: string,
): Promise<{ ok: true } | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const match = ISSUED_PATH.exec(path);
  if (match?.[1] !== id) return { ok: false, error: "Foto tidak valid." };
  const fileName = match[2];
  const date = tanggalFotoSchema(today).safeParse(tanggal);
  if (!date.success) return { ok: false, error: date.error.issues[0].message };

  const state = await photoState(db, id);
  if (!state) return NOT_FOUND;
  if (!state.setuju_difoto) return NO_CONSENT;

  const bucket = db.storage.from(FOTO_BUCKET);
  const listed = await bucket.list(id, { search: fileName });
  if (listed.error || !listed.data?.some((f) => f.name === fileName)) return { ok: false, error: UPLOAD_FAILED };

  const { error } = await db.from("lansia").update({ foto_path: path, tanggal_foto: date.data }).eq("id", id);
  failIf(error, "Foto tidak dapat disimpan.");

  // Best effort: an orphaned old file is harmless, the record is what counts.
  if (state.foto_path && state.foto_path !== path) await bucket.remove([state.foto_path]);
  return { ok: true };
}

/** PRD 8.10: once consent to be photographed is withdrawn, the stored photo goes. */
export async function hapusFotoTanpaPersetujuan(db: Db, id: string): Promise<void> {
  const state = await photoState(db, id);
  if (!state?.foto_path || state.setuju_difoto) return;
  await db.storage.from(FOTO_BUCKET).remove([state.foto_path]);
  const { error } = await db.from("lansia").update({ foto_path: null, tanggal_foto: null }).eq("id", id);
  failIf(error, "Foto tidak dapat dihapus.");
}
