import type { FotoBaru } from "./foto-olah";

type Refusal = { ok: false; error: string };

/** The two Server Actions the browser needs; injected so this stays testable. */
export type FotoActions = {
  minta: (id: string) => Promise<{ ok: true; path: string; signedUrl: string; thumbSignedUrl: string } | Refusal>;
  simpan: (id: string, path: string, tanggal: string) => Promise<{ ok: true } | Refusal>;
};

const FAILED = "Foto gagal diunggah.";

/**
 * Uploads a processed photo and its thumbnail straight to the private bucket
 * through one-time signed URLs (Vercel caps request bodies near 4.5 MB), then
 * lets the server record it. Returns an error message, or null.
 */
export async function uploadFoto(
  actions: FotoActions,
  id: string,
  foto: FotoBaru,
  tanggal: string,
  put: typeof fetch = fetch,
): Promise<string | null> {
  const target = await actions.minta(id);
  if (!target.ok) return target.error;

  const files: Array<[string, Blob]> = [
    [target.signedUrl, foto.utama],
    [target.thumbSignedUrl, foto.thumb],
  ];
  try {
    for (const [url, body] of files) {
      const res = await put(url, {
        method: "PUT",
        body,
        headers: { "content-type": "image/jpeg", "x-upsert": "false" },
      });
      if (!res.ok) return FAILED;
    }
  } catch {
    return FAILED;
  }

  const recorded = await actions.simpan(id, target.path, tanggal);
  return recorded.ok ? null : recorded.error;
}
