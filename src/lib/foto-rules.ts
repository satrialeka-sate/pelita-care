// Same limits as the private bucket foto-lansia (migration init): checked in
// the browser for a quick message, enforced again by the server and Storage.

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const FOTO_MAX_BYTES = 5 * 1024 * 1024;
export const FOTO_ACCEPT = Object.keys(TYPES).join(",");

export const fotoExt = (type: string): string | null => TYPES[type] ?? null;

/** An error message for an unusable file, or null. */
export function checkFoto(file: { type: string; size: number }): string | null {
  if (!fotoExt(file.type)) return "Foto harus berformat JPG, PNG, atau WebP";
  if (file.size === 0) return "File foto kosong";
  if (file.size > FOTO_MAX_BYTES) return "Ukuran foto maksimal 5 MB";
  return null;
}
