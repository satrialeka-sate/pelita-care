import { describe, expect, it } from "vitest";
import { exportHeader, fieldByColumn, LANSIA_FIELDS, optionLabel } from "./lansia-fields";

const numbered = LANSIA_FIELDS.filter((f) => f.no !== null);

describe("LANSIA_FIELDS (PRD 7, numbered in the client's order)", () => {
  it("has numbers 1 to 47, in order, each once", () => {
    expect(numbered.map((f) => f.no)).toEqual(Array.from({ length: 47 }, (_, i) => i + 1));
  });

  it("keeps the client's labels for anchor columns", () => {
    const label = (no: number) => numbered.find((f) => f.no === no)?.label;
    expect(label(1)).toBe("ID Lansia");
    expect(label(6)).toBe("NIK KTP");
    expect(label(9)).toBe("Usia");
    expect(label(16)).toBe("Nama Kontak Darurat 1");
    expect(label(21)).toBe("No. HP Kontak Darurat 2");
    expect(label(41)).toBe("Prioritas Pelayanan");
    expect(label(47)).toBe("Tanggal Foto");
  });

  it("puts the consent fields after no. 47, unnumbered", () => {
    const tail = LANSIA_FIELDS.slice(LANSIA_FIELDS.findIndex((f) => f.no === 47) + 1);
    expect(tail.map((f) => f.no)).toEqual([null, null, null, null]);
    expect(tail.map((f) => f.label)).toEqual([
      "Setuju Didata",
      "Setuju Difoto",
      "Setuju Kontak Dihubungi",
      "Pemberi Persetujuan",
    ]);
  });

  it("assigns every field to the form step from PRD 7", () => {
    const steps = (no: number) => numbered.find((f) => f.no === no)?.step;
    expect(steps(1)).toBeNull(); // kode: generated, not in the form
    expect([2, 3, 4, 5, 6, 7, 8, 9].map(steps)).toEqual(Array(8).fill(1));
    expect([10, 11, 12, 13, 14, 15].map(steps)).toEqual(Array(6).fill(2));
    expect([16, 17, 18, 19, 20, 21].map(steps)).toEqual(Array(6).fill(3));
    expect([22, 23, 24, 25, 26, 27, 28].map(steps)).toEqual(Array(7).fill(4));
    expect([29, 30, 31, 32, 33, 34].map(steps)).toEqual(Array(6).fill(5));
    expect([35, 36, 37, 38, 39, 40].map(steps)).toEqual(Array(6).fill(6));
    expect([41, 42, 43, 44, 45].map(steps)).toEqual(Array(5).fill(7));
    expect([46, 47].map(steps)).toEqual([8, 8]);
    expect(LANSIA_FIELDS.slice(-4).every((f) => f.step === 8)).toBe(true);
  });

  // #119 (client, 8 Dec 2026): Agama is new, so it has no spreadsheet number.
  it("adds Agama right after Usia on step 1, unnumbered", () => {
    const i = LANSIA_FIELDS.findIndex((f) => f.label === "Agama");
    expect(LANSIA_FIELDS[i - 1].label).toBe("Usia");
    expect(LANSIA_FIELDS[i]).toMatchObject({ no: null, step: 1, source: { kind: "column", column: "agama" } });
    expect(LANSIA_FIELDS[i].options?.map((o) => o.label)).toEqual([
      "Islam",
      "Kristen",
      "Katolik",
      "Hindu",
      "Buddha",
      "Konghucu",
    ]);
  });

  it("marks exactly the values PRD 8.11 shows masked or locked", () => {
    expect(LANSIA_FIELDS.filter((f) => f.sensitive).map((f) => f.no)).toEqual([6, 18, 21, 37, 45]);
  });

  it("maps the six needs (29-34) to a checkbox plus a note", () => {
    const needs = numbered.filter((f) => f.source.kind === "need");
    expect(needs.map((f) => f.no)).toEqual([29, 30, 31, 32, 33, 34]);
    expect(fieldByColumn("butuh_pangan")?.source).toEqual({
      kind: "need",
      flag: "butuh_pangan",
      note: "ket_pangan",
    });
  });

  it("maps contacts 16-21 to the kontak_darurat table (slot + part)", () => {
    const contacts = numbered.filter((f) => f.source.kind === "contact").map((f) => f.source);
    expect(contacts).toEqual([
      { kind: "contact", urutan: 1, part: "nama" },
      { kind: "contact", urutan: 1, part: "hubungan" },
      { kind: "contact", urutan: 1, part: "no_hp" },
      { kind: "contact", urutan: 2, part: "nama" },
      { kind: "contact", urutan: 2, part: "hubungan" },
      { kind: "contact", urutan: 2, part: "no_hp" },
    ]);
  });

  it("has unique labels so export headers are unambiguous", () => {
    const labels = LANSIA_FIELDS.map((f) => f.label);
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe("fieldByColumn", () => {
  it("finds a field by its database column", () => {
    expect(fieldByColumn("nik")?.no).toBe(6);
    expect(fieldByColumn("ket_rumah")?.no).toBe(34); // note half of a need
  });

  it("returns undefined for columns that are not profile fields", () => {
    expect(fieldByColumn("created_at")).toBeUndefined();
  });
});

describe("optionLabel", () => {
  it("translates a stored value to its Indonesian label", () => {
    expect(optionLabel(fieldByColumn("status_tinggal")!, "pasangan_lansia")).toBe("Bersama pasangan lansia");
    expect(optionLabel(fieldByColumn("rentang_pendapatan")!, "kurang_1jt")).toBe("< Rp1 juta");
  });

  // corner case: a value saved before the client changed the list must
  // still show (and export) instead of disappearing.
  it("falls back to the raw value when it is not in the list any more", () => {
    expect(optionLabel(fieldByColumn("faskes_rujukan")!, "Klinik Lama")).toBe("Klinik Lama");
  });

  it("returns an empty string for empty values", () => {
    expect(optionLabel(fieldByColumn("mobilitas")!, null)).toBe("");
  });

  it("returns the raw value for fields without an option list", () => {
    expect(optionLabel(fieldByColumn("alamat")!, "Jl. Uji")).toBe("Jl. Uji");
  });

  it("joins multi-select values (alat bantu) with commas", () => {
    expect(optionLabel(fieldByColumn("alat_bantu")!, ["tongkat", "kacamata"])).toBe("Tongkat, Kacamata");
  });
});

describe("exportHeader (Excel / Google Sheets, later phase)", () => {
  it("lists every label in the client's column order", () => {
    const header = exportHeader();
    expect(header).toHaveLength(52);
    expect(header.slice(0, 4)).toEqual(["ID Lansia", "Tanggal Pendataan", "Status", "Nama Lengkap"]);
    expect(header.at(-1)).toBe("Pemberi Persetujuan");
  });
});
