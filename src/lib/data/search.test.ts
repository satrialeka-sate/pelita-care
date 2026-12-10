import { describe, expect, it } from "vitest";
import { toSearchFilter } from "./search";

const conditions = (filter: string | null) => filter?.split(",") ?? [];

describe("toSearchFilter (PRD 5.3: nama, panggilan, kode, RT)", () => {
  it("searches full name, nickname and kode, case-insensitively", () => {
    expect(toSearchFilter("Siti")).toBe(
      "nama_lengkap.ilike.*Siti*,nama_panggilan.ilike.*Siti*,kode.ilike.*Siti*",
    );
  });

  it.each([
    ["RT 3", "03"],
    ["rt03", "03"],
    ["3", "03"],
    ["08", "08"],
    ["9", "09"],
    ["RT 10", "10"],
    ["rt010", "10"],
  ])("also matches the RT for %s", (input, rt) => {
    expect(conditions(toSearchFilter(input))).toContain(`rt.eq.${rt}`);
  });

  it("does not treat out-of-range numbers as an RT (boundary: 11, 0)", () => {
    expect(conditions(toSearchFilter("11"))).not.toContain("rt.eq.11");
    expect(conditions(toSearchFilter("0"))).not.toContain("rt.eq.00");
  });

  it("trims and collapses spaces", () => {
    expect(toSearchFilter("  Siti   Aminah ")).toContain("nama_lengkap.ilike.*Siti Aminah*");
  });

  it.each(["", "   ", ",,()", "*%"])("returns null when nothing searchable is left (%j)", (input) => {
    expect(toSearchFilter(input)).toBeNull();
  });

  // [OWASP A03:2021 Injection] PostgREST or() syntax: commas separate
  // conditions, parentheses group them, * and % are wildcards.
  it("cannot inject an extra filter condition", () => {
    const filter = toSearchFilter("x,status.eq.meninggal");
    expect(conditions(filter)).toHaveLength(3);
    expect(filter).not.toMatch(/(^|,)status\.eq\./);
  });

  it("cannot open a nested group with parentheses", () => {
    expect(toSearchFilter("a),or(status.eq.pindah")).not.toMatch(/[()]/);
  });

  it("strips wildcards and quotes so a search cannot match everything", () => {
    expect(toSearchFilter('%*"\\Siti')).toBe(
      "nama_lengkap.ilike.*Siti*,nama_panggilan.ilike.*Siti*,kode.ilike.*Siti*",
    );
  });

  it("caps very long input at 50 characters", () => {
    const filter = toSearchFilter("a".repeat(500))!;
    expect(filter).toContain(`*${"a".repeat(50)}*`);
    expect(filter).not.toContain("a".repeat(51));
  });
});
