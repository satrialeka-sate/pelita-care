import { describe, expect, it } from "vitest";
import { emptyLaporan, laporanSchema, tindakLanjut, type LaporanDraft } from "./laporan-schema";
import { firstErrors } from "./schema-utils";

const draft = (overrides: Partial<LaporanDraft> = {}): LaporanDraft => ({
  ...emptyLaporan({ rencana_kegiatan: ["ngobrol"] }),
  kehadiran: "bertemu",
  kondisi: "baik",
  ...overrides,
});

const errorsOf = (d: LaporanDraft, kirim = true) => {
  const r = laporanSchema(kirim).safeParse(d);
  return r.success ? {} : firstErrors(r.error);
};

describe("emptyLaporan (PRD 6.4)", () => {
  it("ticks the planned activities and keeps the priority by default", () => {
    expect(emptyLaporan({ rencana_kegiatan: ["ngobrol", "cek_kesehatan"] })).toEqual({
      kehadiran: "",
      kondisi: "",
      kegiatan_dilakukan: ["ngobrol", "cek_kesehatan"],
      tekanan_darah: "",
      gula_darah: "",
      kebutuhan_baru: [],
      rekomendasi_prioritas: "tetap",
      catatan_laporan: "",
    });
  });

  it("resumes a saved draft", () => {
    const resumed = emptyLaporan({
      rencana_kegiatan: ["ngobrol"],
      kehadiran: "bertemu",
      kondisi: null,
      kegiatan_dilakukan: ["cek_kesehatan"],
      tekanan_darah: "150/95",
      gula_darah: null,
      kebutuhan_baru: ["pangan"],
      rekomendasi_prioritas: "naikkan",
      catatan_laporan: "Pusing",
    });
    expect(resumed).toMatchObject({
      kehadiran: "bertemu",
      kondisi: "",
      kegiatan_dilakukan: ["cek_kesehatan"],
      tekanan_darah: "150/95",
      gula_darah: "",
      kebutuhan_baru: ["pangan"],
      rekomendasi_prioritas: "naikkan",
      catatan_laporan: "Pusing",
    });
  });

  it("falls back to the plan when a draft has no activities yet", () => {
    expect(emptyLaporan({ rencana_kegiatan: ["ngobrol"], kegiatan_dilakukan: [] }).kegiatan_dilakukan).toEqual([
      "ngobrol",
    ]);
  });
});

describe("laporanSchema", () => {
  it("normalises a report to send", () => {
    expect(laporanSchema(true).parse(draft({ tekanan_darah: " 150/95 ", kebutuhan_baru: ["pangan", "pangan"] }))).toEqual({
      kehadiran: "bertemu",
      kondisi: "baik",
      kegiatan_dilakukan: ["ngobrol"],
      tekanan_darah: "150/95",
      gula_darah: null,
      kebutuhan_baru: ["pangan"],
      rekomendasi_prioritas: "tetap",
      catatan_laporan: null,
    });
  });

  it("requires attendance, and a condition when the lansia was met", () => {
    expect(errorsOf(draft({ kehadiran: "", kondisi: "" }))).toEqual({ kehadiran: "Pilih kehadiran" });
    expect(errorsOf(draft({ kondisi: "" }))).toEqual({ kondisi: "Pilih kondisi saat kunjungan" });
  });

  it("drops the condition when the lansia was not met", () => {
    expect(laporanSchema(true).parse(draft({ kehadiran: "tidak_di_rumah", kondisi: "baik" })).kondisi).toBeNull();
  });

  it("a draft may be incomplete but is still allow-listed", () => {
    expect(errorsOf(draft({ kehadiran: "", kondisi: "" }), false)).toEqual({});
    expect(laporanSchema(false).parse(draft({ kehadiran: "", kondisi: "" }))).toMatchObject({
      kehadiran: null,
      kondisi: null,
    });
    expect(errorsOf(draft({ kehadiran: "pergi" }), false)).toEqual({ kehadiran: "Pilih dari daftar" });
  });

  it("rejects unknown choices and long text", () => {
    expect(
      errorsOf(
        draft({
          kondisi: "sakit",
          kebutuhan_baru: ["uang"],
          rekomendasi_prioritas: "hapus",
          tekanan_darah: "1".repeat(21),
          catatan_laporan: "a".repeat(1001),
        }),
      ),
    ).toEqual({
      kondisi: "Pilih dari daftar",
      kebutuhan_baru: "Pilih dari daftar",
      rekomendasi_prioritas: "Pilih dari daftar",
      tekanan_darah: "Maksimal 20 karakter",
      catatan_laporan: "Maksimal 1000 karakter",
    });
  });

  it("strips unknown keys such as status or foto_path", () => {
    const parsed = laporanSchema(true).parse({ ...draft(), status: "selesai", foto_path: "x" });
    expect(parsed).not.toHaveProperty("status");
    expect(parsed).not.toHaveProperty("foto_path");
  });
});

describe("tindakLanjut (PRD 6.5: a summary only, no real task is made)", () => {
  it("is empty for a calm visit without new needs", () => {
    expect(tindakLanjut({ kehadiran: "bertemu", kondisi: "baik", kebutuhan_baru: [], rekomendasi_prioritas: "tetap" })).toEqual(
      [],
    );
  });

  it("maps emergencies, needs, priority advice and missed visits in that order", () => {
    const items = tindakLanjut({
      kehadiran: "bertemu",
      kondisi: "darurat",
      kebutuhan_baru: ["pangan", "transportasi", "kesehatan", "pendampingan", "sosial", "alat_bantu", "rumah"],
      rekomendasi_prioritas: "naikkan",
    });
    expect(items.map((i) => i.judul)).toEqual([
      "Penanganan darurat",
      "Cek kesehatan / obat",
      "Bantuan pangan",
      "Antar berobat",
      "Pendampingan",
      "Dukungan sosial / emosional",
      "Alat bantu",
      "Perbaikan rumah / lingkungan",
      "Tinjau prioritas: naikkan",
    ]);
    expect(items.find((i) => i.judul === "Antar berobat")?.keterangan).toBe("Untuk tim Antar Lansia");
    expect(items.find((i) => i.judul === "Bantuan pangan")?.keterangan).toBe("Untuk tim Berbagi");
  });

  it("asks to reschedule when the lansia was not met", () => {
    expect(
      tindakLanjut({ kehadiran: "ditunda", kondisi: null, kebutuhan_baru: [], rekomendasi_prioritas: "turunkan" }).map(
        (i) => i.judul,
      ),
    ).toEqual(["Tinjau prioritas: turunkan", "Jadwalkan ulang kunjungan"]);
  });
});
