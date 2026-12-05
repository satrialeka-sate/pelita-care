import "server-only";
import { firstErrors, lansiaSchema } from "@/lib/lansia-schema";
import type { Db } from "@/lib/supabase/server";
import { DataError } from "./errors";
import { hapusFotoTanpaPersetujuan } from "./foto";
import { isUuid } from "./lansia";

export type SimpanResult =
  | { ok: true; id: string; kode: string }
  | { ok: false; errors: Record<string, string> };

const NOT_FOUND: SimpanResult = { ok: false, errors: { form: "Data lansia tidak ditemukan." } };

/**
 * Validates an untrusted form draft on the server and saves it in one
 * transaction (database function simpan_lansia). Without `id` a new lansia
 * is added; with `id` that lansia is updated and its contacts replaced.
 */
export async function simpanLansia(
  db: Db,
  draft: unknown,
  opts: { id?: string; today: string },
): Promise<SimpanResult> {
  if (opts.id !== undefined && !isUuid(opts.id)) return NOT_FOUND;

  const parsed = lansiaSchema(opts.today).safeParse(draft);
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };

  const { kontak_1, kontak_2, ...profil } = parsed.data;
  // Both contacts are optional (Revisi 1 §5.1 no. 3); empty ones are not sent.
  const kontak = [
    ...(kontak_1 ? [{ urutan: 1, ...kontak_1 }] : []),
    ...(kontak_2 ? [{ urutan: 2, ...kontak_2 }] : []),
  ];

  const { data, error } = await db
    .rpc("simpan_lansia", {
      // Generated types mark every argument required; null means "insert".
      p_id: (opts.id ?? null) as string,
      p_lansia: profil,
      p_kontak: kontak,
    })
    .single();

  if (error?.code === "P0002") return NOT_FOUND;
  if (error || !data) throw new DataError("Data lansia tidak dapat disimpan.", error?.code);
  // PRD 8.10: a photo may only be kept while there is consent to be photographed.
  if (opts.id && !profil.setuju_difoto) await hapusFotoTanpaPersetujuan(db, data.id);
  return { ok: true, id: data.id, kode: data.kode };
}
