// Revisi 1 §6.2: photos are resized in the browser before upload. Drawing
// onto a canvas and re-encoding keeps only pixels, so EXIF (GPS included)
// never leaves the phone.

/** A processed photo: the main JPEG and its square thumbnail. */
export type FotoBaru = { utama: Blob; thumb: Blob };
export type HasilOlah = { ok: true; foto: FotoBaru } | { ok: false; error: string };

/** Camera photos are often 4–10 MB; the limit before processing. */
export const FOTO_MENTAH_MAX_BYTES = 20 * 1024 * 1024;
/** Same as the private bucket foto-lansia (migration init). */
export const FOTO_MAX_BYTES = 5 * 1024 * 1024;
export const FOTO_TIDAK_DIDUKUNG = "Format foto tidak didukung. Coba foto lain.";

const UTAMA_PX = 1280;
const THUMB_PX = 256;

type Area = { sx: number; sy: number; sw: number; sh: number; dw: number; dh: number };

function encode(bitmap: ImageBitmap, a: Area, quality: number): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = a.dw;
  canvas.height = a.dh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  // JPEG has no alpha: transparent PNG pixels would otherwise turn black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, a.dw, a.dh);
  ctx.drawImage(bitmap, a.sx, a.sy, a.sw, a.sh, 0, 0, a.dw, a.dh);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** Resizes a picked photo; returns the two JPEGs or a message for the user. */
export async function olahFoto(file: Blob): Promise<HasilOlah> {
  if (file.size === 0) return { ok: false, error: "File foto kosong" };
  if (file.size > FOTO_MENTAH_MAX_BYTES) return { ok: false, error: "Ukuran foto maksimal 20 MB" };

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return { ok: false, error: FOTO_TIDAK_DIDUKUNG };
  }

  try {
    const { width: w, height: h } = bitmap;
    const scale = Math.min(1, UTAMA_PX / Math.max(w, h));
    const side = Math.min(w, h);
    const thumbPx = Math.min(THUMB_PX, side);
    const utama = await encode(
      bitmap,
      { sx: 0, sy: 0, sw: w, sh: h, dw: Math.round(w * scale), dh: Math.round(h * scale) },
      0.8,
    );
    const thumb = await encode(
      bitmap,
      { sx: (w - side) / 2, sy: (h - side) / 2, sw: side, sh: side, dw: thumbPx, dh: thumbPx },
      0.75,
    );
    if (!utama || !thumb) return { ok: false, error: FOTO_TIDAK_DIDUKUNG };
    if (utama.size > FOTO_MAX_BYTES) return { ok: false, error: "Ukuran foto maksimal 5 MB" };
    return { ok: true, foto: { utama, thumb } };
  } finally {
    bitmap.close();
  }
}
