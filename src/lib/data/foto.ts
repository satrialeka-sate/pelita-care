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

/** Photo columns of v_lansia: the profile photo, apart from the gallery (#122). */
export const FOTO_COLUMNS = "foto_path, foto_thumb_path, setuju_difoto";
type FotoPaths = { foto_path: string | null; foto_thumb_path: string | null; setuju_difoto: boolean | null };
export type WithFotoUrl<T> = Omit<T, "foto_path" | "foto_thumb_path"> & { foto_url: string | null };

/** The file an avatar shows: the thumbnail, or the main photo from before thumbnails. */
const avatarPath = (row: Partial<FotoPaths>) => (row.setuju_difoto ? (row.foto_thumb_path ?? row.foto_path ?? null) : null);

/**
 * 10-minute signed URLs for many files in one Storage call (Revisi 1 §3.3).
 * Suspicious paths are never signed [OWASP A01:2021]; a file that cannot be
 * signed is simply missing from the map.
 */
async function signMany(db: Db, candidates: Array<string | null>): Promise<Map<string, string>> {
  const paths = [...new Set(candidates.filter((p): p is string => p !== null && SAFE_PATH.test(p)))];
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const { data } = await db.storage.from(FOTO_BUCKET).createSignedUrls(paths, FOTO_URL_SECONDS);
  for (const { path, signedUrl, error } of data ?? []) if (path && signedUrl && !error) urls.set(path, signedUrl);
  return urls;
}

/**
 * Replaces each row's photo paths with a signed URL of its thumbnail, so
 * paths never reach the browser. No consent, no photo (PRD 8.10). A failed
 * signature just shows the initials.
 */
export async function withFotoUrl<T extends Partial<FotoPaths>>(db: Db, rows: T[]): Promise<WithFotoUrl<T>[]> {
  const urls = await signMany(db, rows.map(avatarPath));
  return rows.map((row) => {
    const path = avatarPath(row);
    const rest: Partial<FotoPaths> = { ...row };
    delete rest.foto_path;
    delete rest.foto_thumb_path;
    return { ...(rest as Omit<T, "foto_path" | "foto_thumb_path">), foto_url: path ? (urls.get(path) ?? null) : null };
  });
}

/** One photo of the gallery as the browser sees it: no paths. */
export type GaleriFoto = { id: string; thumbUrl: string | null; tanggal: string; kunjunganTanggal: string | null };
export type Galeri = { fotos: GaleriFoto[]; heroUrl: string | null };

export const GALERI_MAX = 9;
const GALERI_FAILED = "Foto tidak dapat dimuat.";
type GaleriRow = {
  id: string;
  path: string;
  thumb_path: string | null;
  tanggal_foto: string;
  kunjungan: { tanggal: string } | null;
};

/**
 * The lansia's gallery for the detail page (Revisi 1 §6.4): newest nine
 * first, thumbnails plus the newest main photo (the hero) signed together.
 */
export async function getGaleri(db: Db, lansiaId: string): Promise<Galeri> {
  if (!isUuid(lansiaId)) return { fotos: [], heroUrl: null };
  const { data, error } = await db
    .from("foto_lansia")
    .select("id, path, thumb_path, tanggal_foto, kunjungan:kunjungan_id(tanggal)")
    .eq("lansia_id", lansiaId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(GALERI_MAX);
  failIf(error, GALERI_FAILED);
  const rows = (data ?? []) as GaleriRow[];
  const thumbs = rows.map((r) => r.thumb_path ?? r.path);
  const hero = rows[0]?.path ?? null;
  const urls = await signMany(db, [...thumbs, hero]);
  return {
    heroUrl: hero ? (urls.get(hero) ?? null) : null,
    fotos: rows.map((r, i) => ({
      id: r.id,
      thumbUrl: urls.get(thumbs[i]) ?? null,
      tanggal: r.tanggal_foto,
      kunjunganTanggal: r.kunjungan?.tanggal ?? null,
    })),
  };
}

/** Signed URL of one gallery photo's main file, when the viewer needs it. */
export async function getFotoUtama(db: Db, fotoId: string): Promise<string | null> {
  if (!isUuid(fotoId)) return null;
  const { data, error } = await db.from("foto_lansia").select("path").eq("id", fotoId).maybeSingle();
  failIf(error, GALERI_FAILED);
  return getFotoUrl(db, data?.path ?? null);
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

// ------------------------------------------------------ profile photo
// Issue #122 (client 8 Dec 2026): the KTP-like profile photo lives on the
// lansia row, in <id>/profil/, and a gallery upload never changes it.

const profilFolder = (id: string) => `${id}/profil`;

/** Upload URLs for a new profile photo; PRD 8.10: only with consent. */
export async function mintaUploadFotoProfil(db: Db, id: string): Promise<UploadTarget | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const state = await photoState(db, id);
  if (!state) return NOT_FOUND;
  if (!state.setuju_difoto) return NO_CONSENT;
  return mintaUploadUrl(db, profilFolder(id));
}

/** Only a path mintaUploadFotoProfil could have issued: <uuid>/profil/<uuid>.jpg. */
const PROFIL_PATH = new RegExp(`^(${UUID_PART})/profil/(${UUID_PART})\\.jpg$`);

/**
 * Makes an uploaded photo the lansia's profile photo and deletes the old
 * one's files. The path must be one the server issued for this lansia and
 * the files must exist [OWASP A01:2021]; the database checks consent again.
 */
export async function simpanFotoProfil(
  db: Db,
  id: string,
  path: string,
  tanggal: string,
  today: string,
): Promise<{ ok: true } | Refusal> {
  if (!isUuid(id)) return NOT_FOUND;
  const match = PROFIL_PATH.exec(path);
  if (match?.[1] !== id) return { ok: false, error: "Foto tidak valid." };
  const date = tanggalFotoSchema(today).safeParse(tanggal);
  if (!date.success) return { ok: false, error: date.error.issues[0].message };

  const state = await photoState(db, id);
  if (!state) return NOT_FOUND;
  if (!state.setuju_difoto) return NO_CONSENT;
  if (!(await sudahDiunggah(db, profilFolder(id), match[2]))) return { ok: false, error: UPLOAD_FAILED };

  const { data, error } = await db.rpc("ganti_foto_profil", {
    p_lansia_id: id,
    p_path: path,
    p_thumb_path: thumbOf(path),
    p_tanggal: date.data,
  });
  failIf(error, "Foto profil tidak dapat disimpan.");
  // The same path sent twice replaces itself: keep that file.
  await hapusFileFoto(db, (data as FotoFiles[]).filter((r) => r.path !== path));
  return { ok: true };
}

/** Clears the profile photo; returns its files without deleting them. */
async function lepasFotoProfil(db: Db, id: string): Promise<FotoFiles[]> {
  const { data, error } = await db.rpc("hapus_foto_profil", { p_lansia_id: id });
  failIf(error, "Foto tidak dapat dihapus.");
  return data as FotoFiles[];
}

/** Removes the profile photo from the Detail page: row first, then files. */
export async function hapusFotoProfil(db: Db, id: string): Promise<{ ok: true } | Refusal> {
  const gone: Refusal = { ok: false, error: "Foto profil tidak ditemukan." };
  if (!isUuid(id)) return gone;
  const rows = await lepasFotoProfil(db, id);
  if (rows.length === 0) return gone;
  await hapusFileFoto(db, rows);
  return { ok: true };
}

/** PRD 8.10: once consent to be photographed is withdrawn, the gallery and the profile photo go. */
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
  const profil = await lepasFotoProfil(db, id);
  await hapusFileFoto(db, [...(data as FotoFiles[]), ...profil]);
}
