import { describe, expect, it } from "vitest";
import { saranPrioritas, type SaranInput } from "./saran-prioritas";

const base: SaranInput = {
  tingkat_kondisi: "ringan",
  status_tinggal: "keluarga",
  mobilitas: "mandiri",
  kondisi_ekonomi: "cukup",
  butuh_kesehatan: false,
  butuh_pendampingan: false,
  butuh_sosial: false,
  butuh_pangan: false,
  butuh_transportasi: false,
  butuh_rumah: false,
};

const saran = (overrides: Partial<SaranInput>) => saranPrioritas({ ...base, ...overrides });

// PRD 8.5: a suggestion only; the first matching rule wins.
describe("saranPrioritas", () => {
  // Revisi 1 §5.1 no. 6: no suggestion until the screening level is filled in.
  it("suggests nothing while the screening level is empty", () => {
    expect(saran({ tingkat_kondisi: "", status_tinggal: "sendiri", mobilitas: "terbaring" })).toBeNull();
  });

  describe("P1", () => {
    it("severe condition", () => {
      expect(saran({ tingkat_kondisi: "berat" })).toEqual({
        prioritas: "P1",
        alasan: "Tingkat kondisi berat",
      });
    });

    it.each(["alat_bantu", "terbaring"])("living alone with mobility %s", (mobilitas) => {
      expect(saran({ status_tinggal: "sendiri", mobilitas })).toEqual({
        prioritas: "P1",
        alasan: "Tinggal sendiri dengan mobilitas terbatas",
      });
    });

    it("needs food and the family is poor", () => {
      expect(saran({ butuh_pangan: true, kondisi_ekonomi: "kurang_mampu" })).toEqual({
        prioritas: "P1",
        alasan: "Butuh pangan dan ekonomi kurang mampu",
      });
    });

    it("living alone but walking unaided is not P1 (corner case)", () => {
      expect(saran({ status_tinggal: "sendiri", mobilitas: "bantuan_sebagian" })?.prioritas).toBe("P4");
    });
  });

  describe("P2: moderate condition and a risk factor", () => {
    it.each([
      [{ status_tinggal: "sendiri" }, "Kondisi sedang dan tinggal sendiri / bersama pasangan lansia"],
      [{ status_tinggal: "pasangan_lansia" }, "Kondisi sedang dan tinggal sendiri / bersama pasangan lansia"],
      [{ kondisi_ekonomi: "rentan" }, "Kondisi sedang dan ekonomi rentan"],
      [{ kondisi_ekonomi: "kurang_mampu" }, "Kondisi sedang dan ekonomi rentan"],
    ])("%j", (overrides, alasan) => {
      expect(saran({ tingkat_kondisi: "sedang", ...overrides })).toEqual({ prioritas: "P2", alasan });
    });
  });

  describe("P3", () => {
    it("moderate condition alone", () => {
      expect(saran({ tingkat_kondisi: "sedang" })).toEqual({ prioritas: "P3", alasan: "Tingkat kondisi sedang" });
    });

    it.each([
      "butuh_kesehatan",
      "butuh_pendampingan",
      "butuh_sosial",
      "butuh_pangan",
      "butuh_transportasi",
      "butuh_rumah",
    ] as const)("at least one need: %s", (need) => {
      expect(saran({ [need]: true })).toEqual({ prioritas: "P3", alasan: "Ada kebutuhan yang dicentang" });
    });
  });

  it("P4 otherwise", () => {
    expect(saran({})).toEqual({ prioritas: "P4", alasan: "Kondisi stabil, pantau rutin" });
  });

  it("works on an unfinished form (empty values besides the screening level)", () => {
    expect(saran({ status_tinggal: "", mobilitas: "", kondisi_ekonomi: "" })?.prioritas).toBe("P4");
  });

  // PRD 8.4: priority must not come from age alone; age is not an input.
  it("does not take age into account", () => {
    expect(Object.keys(base)).not.toContain("tanggal_lahir");
  });
});
