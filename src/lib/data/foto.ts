import "server-only";
import { randomUUID } from "node:crypto";
import { tanggalFotoSchema } from "@/lib/lansia-schema";
import type { Db } from "@/lib/supabase/server";
import { DataError, failIf } from "./errors";
import { isUuid } from "./uuid";

export const FOTO_BUCKET = "foto-lansia";
/** PRD 9: photos are only reachable through a 10-minute signed URL. */
export const FOTO_URL_SECONDS = 600;

// Paths look like "<lansia-id>/<file>.jpg". Anything that could climb out of
// that layout is refused before Storage is called. [OWASP A01:2021]
const SAFE_PATH = /^(?!\/)(?!.*\.\.)[^\\]+$/;

/** Signed URL for a lansia photo, or null (no photo, bad path, or storage error). */
export async function getFotoUrl(
  db: Db,
  path: string | null,
): Promise<string | null> {
  if (!path || !SAFE_PATH.test(path)) return null;
  const { data, error } = await db.storage
    .from(FOTO_BUCKET)
    .createSignedUrl(path, FOTO_URL_SECONDS);
  // A missing photo must not break the detail page; the error text is not logged.
  if (error || !data) return null;
  return data.signedUrl;
}

/** Photo columns of v_lansia: the newest gallery photo (Revisi 1 §6.3). */
export const FOTO_COLUMNS = "foto_path, foto_thumb_path, setuju_difoto";
type FotoPaths = { foto_path: string | null; foto_thumb_path: string | null; setuju_difoto: boolean | null };
export type WithFotoUrl<T> = Omit<T, "foto_path" | "foto_thumb_path"> & { foto_url: string | null };

/** The file an avatar shows: the thumbnail, or the main photo from before thumbnails. */
const avatarPath = (row: Partial<FotoPaths>) => {
  const path = row.setuju_difoto ? (row.foto_thumb_path ?? row.foto_path) : null;
  return path && SAFE_PATH.test(path) ? path : null;
};

/**
 * Replaces each row's photo paths with a 10-minute signed URL of its
 * thumbnail, all signed in one Storage call (Revisi 1 §3.3), so paths never
 * reach the browser. No consent, no photo (PRD 8.10). A failed signature
 * just shows the initials.
 */
export async function withFotoUrl<T extends Partial<FotoPaths>>(db: Db, rows: T[]): Promise<WithFotoUrl<T>[]> {
  const paths = [...new Set(rows.map(avatarPath).filter((p): p is string => p !== null))];
  const urls = new Map<string, string>();
  if (paths.length > 0) {
    const { data } = await db.storage.from(FOTO_BUCKET).createSignedUrls(paths, FOTO_URL_SECONDS);
    for (const { path, signedUrl, error } of data ?? []) if (path && signedUrl && !error) urls.set(path, signedUrl);
  }
  return rows.map((row) => {
    const path = avatarPath(row);
    const rest: Partial<FotoPaths> = { ...row };
    delete rest.foto_path;
    delete rest.foto_thumb_path;
    return { ...(rest as Omit<T, "foto_path" | "foto_thumb_path">), foto_url: path ? (urls.get(path) ?? null) : null };
  });
}

// ------------------------------------------------------------ uploads

type Refusal = { ok: false; error: string };

const NOT_FOUND: Refusal = { ok: false, error: "Data lansia tidak ditemukan." };
const NO_CONSENT: Refusal = {
  ok: false,
  error: "Foto hanya boleh diunggah bila lansia setuju difoto",
};
const UPLOAD_FAILED = "Foto gagal diunggah.";

async function photoState(db: Db, id: string) {
  const { data, error } = await db
    .from("lansia")
    .select("setuju_difoto")
    .eq("id", id)
    .maybeSingle();
  failIf(error, "Data foto tidak dapat dimuat.");
  return data;
}

export type UploadTarget = { ok: true; path: string; signedUrl: string; thumbSignedUrl: string };

/**
 * One-time signed upload URLs for a new photo, <folder>/<uuid>.jpg, and its
 * thumbnail <uuid>_t.jpg (Revisi 1 §6.2: the browser always sends JPEG).
 * The server picks the name, so a client can neither choose nor overwrite a file.
 */
export async function mintaUploadUrl(db: Db, folder: string): Promise<UploadTarget> {
  const path = `${folder}/${randomUUID()}.jpg`;
  const bucket = db.storage.from(FOTO_BUCKET);
  const urls: string[] = [];
  for (const target of [path, thumbOf(path)]) {
    const { data, error } = await bucket.createSignedUploadUrl(target);
    if (error || !data) throw new DataError(UPLOAD_FAILED);
    urls.push(data.signedUrl);
  }
  return { ok: true, path, signedUrl: urls[0], thumbSignedUrl: urls[1] };
}

/** The thumbnail beside a photo issued by mintaUploadUrl. */
export const thumbOf = (path: string) => path.replace(/\.jpg$/, "_t.jpg");

export const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** Both files of an issued photo were uploaded to <folder>. */
export async function sudahDiunggah(db: Db, folder: string, name: string): Promise<boolean> {
  const listed = await db.storage.from(FOTO_BUCKET).list(folder, { search: name });
  const names = new Set(listed.data?.map((f) => f.name));
  return !listed.error && names.has(`${name}.jpg`) && names.has(`${name}_t.jpg`);
}

/** A new photo for the lansia's gallery; PRD 8.10: only with consent. */
export async function mintaUploadFoto(db: Db, id: string): Promise<UploadTarget | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const state = await photoState(db, id);
  if (!state) return NOT_FOUND;
  if (!state.setuju_difoto) return NO_CONSENT;
  return mintaUploadUrl(db, id);
}

/** Only a path mintaUploadFoto could have issued: <uuid>/<uuid>.jpg. */
const ISSUED_PATH = new RegExp(`^(${UUID_PART})/(${UUID_PART})\\.jpg$`);

/** Files of a gallery row, as returned by tambah/hapus_foto_lansia. */
export type FotoFiles = { path: string; thumb_path: string | null };

/**
 * Deletes gallery files from Storage after their rows are gone (Revisi 1
 * §6.3). One retry; a file left behind stays private and is never shown,
 * so only the count is logged, never a path or a name.
 */
export async function hapusFileFoto(db: Db, rows: FotoFiles[]): Promise<void> {
  const paths = rows.flatMap((r) =>
    r.thumb_path ? [r.path, r.thumb_path] : [r.path],
  );
  if (paths.length === 0) return;
  const bucket = db.storage.from(FOTO_BUCKET);
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await bucket.remove(paths);
    if (!error) return;
  }
  console.error(`foto-lansia: ${paths.length} file gagal dihapus`);
}

/**
 * Adds a photo to the lansia's gallery (max. 9, newest first) and deletes
 * the files of the photos it pushed out. With kunjunganId the report's
 * previous photo is replaced. The database checks consent again.
 */
export async function tambahFoto(
  db: Db,
  foto: {
    lansiaId: string;
    path: string;
    thumbPath: string | null;
    tanggal: string;
    kunjunganId: string | null;
  },
): Promise<void> {
  const { data, error } = await db.rpc("tambah_foto_lansia", {
    p_lansia_id: foto.lansiaId,
    p_path: foto.path,
    // Both may be SQL null; the generated types mark every argument non-null.
    p_thumb_path: foto.thumbPath as string,
    p_tanggal: foto.tanggal,
    p_kunjungan_id: foto.kunjunganId as string,
  });
  failIf(error, "Foto tidak dapat disimpan.");
  // The same path sent twice replaces itself: keep that file.
  await hapusFileFoto(
    db,
    (data as FotoFiles[]).filter((r) => r.path !== foto.path),
  );
}

/**
 * Records a photo uploaded through mintaUploadFoto as the newest photo of
 * the gallery: the path must be one the server could have issued for this
 * lansia, and the file must exist. [OWASP A01:2021]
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
  const name = match[2];
  const date = tanggalFotoSchema(today).safeParse(tanggal);
  if (!date.success) return { ok: false, error: date.error.issues[0].message };

  const state = await photoState(db, id);
  if (!state) return NOT_FOUND;
  if (!state.setuju_difoto) return NO_CONSENT;

  if (!(await sudahDiunggah(db, id, name)))
    return { ok: false, error: UPLOAD_FAILED };

  await tambahFoto(db, {
    lansiaId: id,
    path,
    thumbPath: thumbOf(path),
    tanggal: date.data,
    kunjunganId: null,
  });
  return { ok: true };
}

/** Manual delete from the photo viewer (Revisi 1 §6.1 no. 8): row, then files. */
export async function hapusFoto(
  db: Db,
  fotoId: string,
): Promise<{ ok: true } | Refusal> {
  const gone: Refusal = { ok: false, error: "Foto tidak ditemukan." };
  if (!isUuid(fotoId)) return gone;
  const { data, error } = await db.rpc("hapus_foto_lansia", {
    p_foto_id: fotoId,
  });
  failIf(error, "Foto tidak dapat dihapus.");
  const rows = data as FotoFiles[];
  if (rows.length === 0) return gone;
  await hapusFileFoto(db, rows);
  return { ok: true };
}

/** PRD 8.10: once consent to be photographed is withdrawn, the whole gallery goes. */
export async function hapusFotoTanpaPersetujuan(
  db: Db,
  id: string,
): Promise<void> {
  const state = await photoState(db, id);
  if (!state || state.setuju_difoto) return;
  const { data, error } = await db
    .from("foto_lansia")
    .delete()
    .eq("lansia_id", id)
    .select("path, thumb_path");
  failIf(error, "Foto tidak dapat dihapus.");
  await hapusFileFoto(db, data as FotoFiles[]);
}
