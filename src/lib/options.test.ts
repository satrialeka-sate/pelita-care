import { describe, expect, it } from "vitest";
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
