import { describe, expect, it } from "vitest";
import * as options from "./options";
import { PRIORITAS, prioritasLabel } from "./options";

describe("PRIORITAS", () => {
  it("lists P1 to P4 in order of urgency", () => {
    expect(PRIORITAS.map((p) => p.value)).toEqual(["P1", "P2", "P3", "P4"]);
  });
});

describe("prioritasLabel", () => {
  it.each([
    ["P1", "P1 · Sangat Tinggi"],
    ["P2", "P2 · Tinggi"],
    ["P3", "P3 · Sedang"],
    ["P4", "P4 · Pantau Rutin"],
  ] as const)("formats %s", (value, label) => {
    expect(prioritasLabel(value)).toBe(label);
  });
});

// Values guarded by a CHECK in supabase/migrations must match exactly, or
// the form would offer a choice the database rejects.
describe("option lists that mirror database CHECK constraints", () => {
  const values = (list: readonly { value: string }[]) => list.map((o) => o.value);

  it.each([
    ["STATUS_LANSIA", options.STATUS_LANSIA, ["aktif", "pindah", "meninggal", "tidak_aktif"]],
    ["JENIS_KELAMIN", options.JENIS_KELAMIN, ["L", "P"]],
    // #119: only the six religions recognised in Indonesia (client decision).
    ["AGAMA", options.AGAMA, ["islam", "kristen", "katolik", "hindu", "buddha", "konghucu"]],
    ["TINGKAT_KONDISI", options.TINGKAT_KONDISI, ["ringan", "sedang", "berat"]],
    ["RT", options.RT, ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]],
  ] as const)("%s matches the database", (_, list, expected) => {
    expect(values(list)).toEqual(expected);
  });
});

describe("every option list", () => {
  const lists = Object.entries(options).filter(([, v]) => Array.isArray(v)) as Array<
    [string, readonly { value: string; label: string }[]]
  >;

  it("is exported (sanity: the registry relies on these)", () => {
    expect(lists.length).toBeGreaterThanOrEqual(15);
  });

  it.each(lists)("%s has unique values and non-empty labels", (_, list) => {
    expect(new Set(list.map((o) => o.value)).size).toBe(list.length);
    expect(list.every((o) => o.label.trim().length > 0)).toBe(true);
  });
});

// Option cards in the form show a short description under the title (Figma 1.6).
describe("lists shown as option cards", () => {
  it.each([
    ["PRIORITAS", options.PRIORITAS],
    ["STATUS_TINGGAL", options.STATUS_TINGGAL],
    ["TINGKAT_KONDISI", options.TINGKAT_KONDISI],
    ["KONDISI_EKONOMI", options.KONDISI_EKONOMI],
  ] as const)("%s has a description for every option", (_, list) => {
    expect(list.every((o) => o.description.trim().length > 0)).toBe(true);
  });
});

describe("HUBUNGAN_KONTAK (usulan)", () => {
  it("stores the label itself, since the column is free text", () => {
    expect(options.HUBUNGAN_KONTAK.every((o) => o.value === o.label)).toBe(true);
    expect(options.HUBUNGAN_KONTAK.map((o) => o.value)).toContain("Tetangga / Ketua RT");
  });
});
