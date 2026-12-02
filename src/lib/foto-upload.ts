import { checkFoto } from "./foto-rules";

type Refusal = { ok: false; error: string };

/** The two Server Actions the browser needs; injected so this stays testable. */
export type FotoActions = {
  minta: (id: string, type: string) => Promise<{ ok: true; path: string; signedUrl: string } | Refusal>;
  simpan: (id: string, path: string, tanggal: string) => Promise<{ ok: true } | Refusal>;
};

const FAILED = "Foto gagal diunggah.";

/**
 * Uploads a photo straight to the private bucket through a one-time signed
 * URL (Vercel caps request bodies near 4.5 MB, below the 5 MB photo limit),
 * then lets the server record it. Returns an error message, or null.
 */
export async function uploadFoto(
  actions: FotoActions,
  id: string,
  file: File,
  tanggal: string,
  put: typeof fetch = fetch,
): Promise<string | null> {
  const invalid = checkFoto(file);
  if (invalid) return invalid;

  const target = await actions.minta(id, file.type);
  if (!target.ok) return target.error;

  try {
    const res = await put(target.signedUrl, {
      method: "PUT",
      body: file,
      headers: { "content-type": file.type, "x-upsert": "false" },
    });
    if (!res.ok) return FAILED;
  } catch {
    return FAILED;
  }

  const recorded = await actions.simpan(id, target.path, tanggal);
  return recorded.ok ? null : recorded.error;
}
