import type { LansiaDetail } from "@/lib/data/lansia";
import { emptyDraft, type LansiaDraft } from "./lansia-schema";

type KontakDraft = LansiaDraft["kontak_1"];

const blank: KontakDraft = { nama: "", hubungan: "", no_hp: "", terverifikasi: false };

function kontakAt(detail: LansiaDetail, urutan: 1 | 2): KontakDraft {
  const k = detail.kontak.find((c) => c.urutan === urutan);
  return k ? { nama: k.nama, hubungan: k.hubungan, no_hp: k.no_hp, terverifikasi: k.terverifikasi } : { ...blank };
}

/**
 * The edit form's starting point: every draft field taken from the stored
 * profile (null -> ""), and nothing else, so system columns such as kode,
 * rw or foto_path never travel back through the form.
 */
export function draftFromDetail(detail: LansiaDetail): LansiaDraft {
  const draft = emptyDraft(detail.tanggal_pendataan);
  const stored = detail as unknown as Record<string, unknown>;
  const fields = draft as unknown as Record<string, unknown>;
  for (const key of Object.keys(fields)) {
    if (key in stored) fields[key] = stored[key] ?? fields[key];
  }
  return {
    ...draft,
    alat_bantu: [...detail.alat_bantu],
    kontak_1: kontakAt(detail, 1),
    kontak_2: kontakAt(detail, 2),
  };
}
