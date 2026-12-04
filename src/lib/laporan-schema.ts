import { z } from "zod";
import { KEBUTUHAN_BARU, KEGIATAN_KUNJUNGAN, KEHADIRAN, KONDISI_KUNJUNGAN, REKOMENDASI_PRIORITAS } from "./options";
import { oneOf, optionalOneOf, optionalText, PICK, someOf } from "./schema-utils";

// PRD 6.4. Kirim Laporan needs attendance (and a condition when the lansia
// was met); Simpan Draf accepts an incomplete report. Both are allow-listed:
// status, foto_path and schedule fields are stripped.

/** `kirim` = Kirim Laporan (complete); otherwise Simpan Draf. */
export function laporanSchema(kirim: boolean) {
  return z
    .object({
      kehadiran: optionalOneOf(KEHADIRAN),
      kondisi: optionalOneOf(KONDISI_KUNJUNGAN),
      kegiatan_dilakukan: someOf(KEGIATAN_KUNJUNGAN),
      tekanan_darah: optionalText(20),
      gula_darah: optionalText(20),
      kebutuhan_baru: someOf(KEBUTUHAN_BARU),
      rekomendasi_prioritas: oneOf(REKOMENDASI_PRIORITAS, PICK),
      catatan_laporan: optionalText(1000),
    })
    .superRefine((d, ctx) => {
      if (!kirim) return;
      if (!d.kehadiran) ctx.addIssue({ code: "custom", path: ["kehadiran"], message: "Pilih kehadiran" });
      else if (d.kehadiran === "bertemu" && !d.kondisi) {
        ctx.addIssue({ code: "custom", path: ["kondisi"], message: "Pilih kondisi saat kunjungan" });
      }
    })
    // The condition only describes a visit where the lansia was met.
    .transform((d) => (d.kehadiran === "bertemu" ? d : { ...d, kondisi: null }));
}

export type LaporanDraft = z.input<ReturnType<typeof laporanSchema>>;
export type LaporanInput = z.output<ReturnType<typeof laporanSchema>>;

type Tersimpan = {
  rencana_kegiatan: readonly string[];
  kehadiran?: string | null;
  kondisi?: string | null;
  kegiatan_dilakukan?: readonly string[];
  tekanan_darah?: string | null;
  gula_darah?: string | null;
  kebutuhan_baru?: readonly string[];
  rekomendasi_prioritas?: string | null;
  catatan_laporan?: string | null;
};

/** The form's start: a saved draft, else the planned activities ticked and the priority kept. */
export function emptyLaporan(v: Tersimpan): LaporanDraft {
  return {
    kehadiran: v.kehadiran ?? "",
    kondisi: v.kondisi ?? "",
    kegiatan_dilakukan: [...(v.kegiatan_dilakukan?.length ? v.kegiatan_dilakukan : v.rencana_kegiatan)],
    tekanan_darah: v.tekanan_darah ?? "",
    gula_darah: v.gula_darah ?? "",
    kebutuhan_baru: [...(v.kebutuhan_baru ?? [])],
    rekomendasi_prioritas: v.rekomendasi_prioritas ?? "tetap",
    catatan_laporan: v.catatan_laporan ?? "",
  };
}

export type TindakLanjut = { jenis: string; judul: string; keterangan: string };

const KOORDINATOR = "Untuk koordinator relawan";

/** Order follows KEBUTUHAN_BARU. */
const PER_KEBUTUHAN: Record<string, Omit<TindakLanjut, "jenis">> = {
  kesehatan: { judul: "Cek kesehatan / obat", keterangan: "Untuk tim Healthy Senior" },
  pangan: { judul: "Bantuan pangan", keterangan: "Untuk tim Berbagi" },
  transportasi: { judul: "Antar berobat", keterangan: "Untuk tim Antar Lansia" },
  pendampingan: { judul: "Pendampingan", keterangan: KOORDINATOR },
  sosial: { judul: "Dukungan sosial / emosional", keterangan: KOORDINATOR },
  alat_bantu: { judul: "Alat bantu", keterangan: KOORDINATOR },
  rumah: { judul: "Perbaikan rumah / lingkungan", keterangan: KOORDINATOR },
};

type Ringkasan = {
  kehadiran: string | null;
  kondisi: string | null;
  kebutuhan_baru: readonly string[];
  rekomendasi_prioritas: string | null;
};

/**
 * PRD 6.5: the "Tindak lanjut" card only summarises the report; no task is
 * created in another module yet.
 */
export function tindakLanjut(r: Ringkasan): TindakLanjut[] {
  const items: TindakLanjut[] = [];
  if (r.kondisi === "darurat") {
    items.push({ jenis: "darurat", judul: "Penanganan darurat", keterangan: "Pastikan 112/119 dan keluarga sudah dihubungi" });
  }
  for (const { value } of KEBUTUHAN_BARU) {
    if (r.kebutuhan_baru.includes(value)) items.push({ jenis: value, ...PER_KEBUTUHAN[value] });
  }
  if (r.rekomendasi_prioritas === "naikkan" || r.rekomendasi_prioritas === "turunkan") {
    items.push({
      jenis: "prioritas",
      judul: `Tinjau prioritas: ${r.rekomendasi_prioritas}`,
      keterangan: "Untuk koordinator; prioritas belum diubah",
    });
  }
  if (r.kehadiran && r.kehadiran !== "bertemu") {
    items.push({ jenis: "jadwal", judul: "Jadwalkan ulang kunjungan", keterangan: "Lansia belum ditemui" });
  }
  return items;
}
