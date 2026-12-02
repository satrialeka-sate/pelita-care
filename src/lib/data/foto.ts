import "server-only";
import type { Db } from "@/lib/supabase/server";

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
