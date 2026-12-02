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
    ["TINGKAT_KONDISI", options.TINGKAT_KONDISI, ["ringan", "sedang", "berat"]],
    ["RT", options.RT, ["01", "02", "03", "04", "05", "06", "07", "08"]],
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
