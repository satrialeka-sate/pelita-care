import { describe, expect, it } from "vitest";
import { emptyJadwal, jadwalSchema, type JadwalDraft } from "./kunjungan-schema";
import { JAM_KUNJUNGAN } from "./options";
import { firstErrors } from "./schema-utils";

const TODAY = "2026-12-02";
const LANSIA = "b0000000-0000-4000-8000-000000000001";
const ENDAH = "a0000000-0000-4000-8000-000000000001";
const BUDI = "a0000000-0000-4000-8000-000000000002";

function valid(overrides: Partial<JadwalDraft> = {}): JadwalDraft {
  return {
    ...emptyJadwal(TODAY),
    lansia_id: LANSIA,
    jam: "09:00",
    rencana_kegiatan: ["ngobrol"],
    relawan_1_id: ENDAH,
    ...overrides,
  };
}

const errorsOf = (draft: JadwalDraft) => {
  const result = jadwalSchema(TODAY).safeParse(draft);
  return result.success ? {} : firstErrors(result.error);
};

describe("JAM_KUNJUNGAN (PRD 6.2: every 30 minutes, 07.00-20.00)", () => {
  it("has 27 slots from 07:00 to 20:00 with Indonesian labels", () => {
    expect(JAM_KUNJUNGAN).toHaveLength(27);
    expect(JAM_KUNJUNGAN[0]).toEqual({ value: "07:00", label: "07.00" });
    expect(JAM_KUNJUNGAN[1]).toEqual({ value: "07:30", label: "07.30" });
    expect(JAM_KUNJUNGAN.at(-1)).toEqual({ value: "20:00", label: "20.00" });
  });
});

describe("emptyJadwal", () => {
  it("defaults to today, a routine visit and no lansia", () => {
    expect(emptyJadwal(TODAY)).toEqual({
      lansia_id: "",
      tanggal: TODAY,
      jam: "",
      jenis: "rutin",
      rencana_kegiatan: [],
      relawan_1_id: "",
      relawan_2_id: "",
      pengingat: [],
      catatan_relawan: "",
    });
  });

  it("takes the lansia and its PIC as Relawan 1 when given", () => {
    const draft = emptyJadwal(TODAY, { id: LANSIA, pic_relawan_id: ENDAH });
    expect(draft.lansia_id).toBe(LANSIA);
    expect(draft.relawan_1_id).toBe(ENDAH);
    expect(emptyJadwal(TODAY, { id: LANSIA, pic_relawan_id: null }).relawan_1_id).toBe("");
  });
});

describe("jadwalSchema (PRD 6.2)", () => {
  it("accepts a valid schedule and normalises optional fields", () => {
    const parsed = jadwalSchema(TODAY).parse(
      valid({ rencana_kegiatan: ["ngobrol", "ngobrol", "cek_kesehatan"], catatan_relawan: "  " }),
    );
    expect(parsed).toEqual({
      lansia_id: LANSIA,
      tanggal: TODAY,
      jam: "09:00",
      jenis: "rutin",
      rencana_kegiatan: ["ngobrol", "cek_kesehatan"],
      relawan_1_id: ENDAH,
      relawan_2_id: null,
      pengingat: [],
      catatan_relawan: null,
    });
  });

  it("strips unknown keys such as status or laporan fields", () => {
    const parsed = jadwalSchema(TODAY).parse({ ...valid(), status: "selesai", kondisi: "baik" });
    expect(parsed).not.toHaveProperty("status");
    expect(parsed).not.toHaveProperty("kondisi");
  });

  it("requires a lansia, a time, a plan and Relawan 1", () => {
    expect(errorsOf(valid({ lansia_id: "", jam: "", rencana_kegiatan: [], relawan_1_id: "" }))).toEqual({
      lansia_id: "Pilih lansia yang dikunjungi",
      jam: "Pilih jam kunjungan",
      rencana_kegiatan: "Pilih minimal satu kegiatan",
      relawan_1_id: "Pilih relawan 1",
    });
  });

  it("rejects a lansia or relawan id that is not a uuid", () => {
    expect(errorsOf(valid({ lansia_id: "1 or 1=1", relawan_2_id: "x" }))).toEqual({
      lansia_id: "Pilih lansia yang dikunjungi",
      relawan_2_id: "Pilih dari daftar",
    });
  });

  it("rejects times outside the 30-minute slots", () => {
    expect(errorsOf(valid({ jam: "06:30" }))).toEqual({ jam: "Pilih jam kunjungan" });
    expect(errorsOf(valid({ jam: "09:15" }))).toEqual({ jam: "Pilih jam kunjungan" });
  });

  it("rejects an unknown visit type, plan or reminder", () => {
    expect(errorsOf(valid({ jenis: "liburan" }))).toEqual({ jenis: "Pilih dari daftar" });
    expect(errorsOf(valid({ rencana_kegiatan: ["menari"] }))).toEqual({ rencana_kegiatan: "Pilih dari daftar" });
    expect(errorsOf(valid({ pengingat: ["3_hari"] }))).toEqual({ pengingat: "Pilih dari daftar" });
  });

  it("does not allow a date before today, an empty date or a fake date", () => {
    expect(errorsOf(valid({ tanggal: "2026-12-01" }))).toEqual({
      tanggal: "Tanggal tidak boleh sebelum hari ini",
    });
    expect(errorsOf(valid({ tanggal: "" }))).toEqual({ tanggal: "Isi tanggal kunjungan" });
    expect(errorsOf(valid({ tanggal: "2026-02-30" }))).toEqual({ tanggal: "Tanggal tidak valid" });
    expect(errorsOf(valid({ tanggal: "2027-01-15" }))).toEqual({});
  });

  it("keeps only 'Tidak perlu' when it is chosen with other reminders", () => {
    expect(jadwalSchema(TODAY).parse(valid({ pengingat: ["h_1", "tidak_perlu"] })).pengingat).toEqual([
      "tidak_perlu",
    ]);
    expect(jadwalSchema(TODAY).parse(valid({ pengingat: ["h_1", "j_2"] })).pengingat).toEqual(["h_1", "j_2"]);
  });

  it("requires Relawan 2 to differ from Relawan 1", () => {
    expect(errorsOf(valid({ relawan_2_id: ENDAH }))).toEqual({
      relawan_2_id: "Relawan 2 harus berbeda dari Relawan 1",
    });
    expect(jadwalSchema(TODAY).parse(valid({ relawan_2_id: BUDI })).relawan_2_id).toBe(BUDI);
  });

  it("limits the note to 500 characters", () => {
    expect(errorsOf(valid({ catatan_relawan: "a".repeat(501) }))).toEqual({
      catatan_relawan: "Maksimal 500 karakter",
    });
  });
});
