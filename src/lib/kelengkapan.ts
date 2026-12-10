import type { LansiaDraft } from "./lansia-schema";

// Revisi 1 §5.2: a lansia is "complete" when these ten fields are filled
// (the ones that used to be required, plus Agama from #119). The same rule lives in SQL as
// v_lansia.data_lengkap; kelengkapan.test.ts keeps the two in step.

export const ISIAN_LENGKAP = [
  { key: "jenis_kelamin", label: "Jenis kelamin", langkah: 1 },
  { key: "tanggal_lahir", label: "Tanggal lahir", langkah: 1 },
  { key: "agama", label: "Agama", langkah: 1 },
  { key: "alamat", label: "Alamat lengkap", langkah: 2 },
  { key: "rt", label: "RT", langkah: 2 },
  { key: "status_tinggal", label: "Status tinggal", langkah: 2 },
  { key: "ada_kontak_1", label: "Kontak darurat 1", langkah: 3 },
  { key: "tingkat_kondisi", label: "Tingkat kondisi", langkah: 4 },
  { key: "prioritas", label: "Prioritas", langkah: 7 },
  { key: "alasan_prioritas", label: "Alasan prioritas", langkah: 7 },
] as const;

type TextKey = Exclude<(typeof ISIAN_LENGKAP)[number]["key"], "ada_kontak_1">;

/** A saved row or a form draft: empty text may be null, undefined or blank. */
export type KelengkapanData = Partial<Record<TextKey, string | null>> & { ada_kontak_1: boolean };

export type IsianKurang = { label: string; langkah: number };

export function cekKelengkapan(data: KelengkapanData): { lengkap: boolean; kurang: IsianKurang[] } {
  const kurang = ISIAN_LENGKAP.filter(({ key }) =>
    key === "ada_kontak_1" ? !data.ada_kontak_1 : !data[key]?.trim(),
  ).map(({ label, langkah }) => ({ label, langkah }));
  return { lengkap: kurang.length === 0, kurang };
}

/** The same check on a form draft: contact 1 counts once anything is typed in it. */
export function kelengkapanDraft(draft: LansiaDraft) {
  const k1 = draft.kontak_1;
  return cekKelengkapan({ ...draft, ada_kontak_1: Boolean(`${k1.nama}${k1.hubungan}${k1.no_hp}`.trim()) });
}
