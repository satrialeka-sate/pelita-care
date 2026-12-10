import { describe, expect, it } from "vitest";
import { buildKebutuhan, buildTitik } from "./infografik";

describe("buildTitik (Revisi 1 §7.4: one square per lansia)", () => {
  it("always lists RT 01–10, squares ordered P1 → P4 → not rated", () => {
    const { rts, tanpaRt } = buildTitik([
      { rt: "03", prioritas: "P4", jumlah: 1 },
      { rt: "03", prioritas: null, jumlah: 2 },
      { rt: "03", prioritas: "P1", jumlah: 2 },
      { rt: "05", prioritas: "P2", jumlah: 1 },
    ]);
    expect(rts.map((r) => r.rt)).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]);
    expect(rts[0]).toEqual({ rt: "01", titik: [], total: 0 });
    expect(rts[2]).toEqual({ rt: "03", titik: ["P1", "P1", "P4", null, null], total: 5 });
    expect(rts[4].titik).toEqual(["P2"]);
    expect(tanpaRt).toBe(0);
  });

  it("counts lansia without an RT apart and ignores unknown RTs or priorities", () => {
    const { rts, tanpaRt } = buildTitik([
      { rt: null, prioritas: "P1", jumlah: 2 },
      { rt: null, prioritas: null, jumlah: 1 },
      { rt: "11", prioritas: "P1", jumlah: 4 },
      { rt: "01", prioritas: "P9", jumlah: 4 },
    ]);
    expect(tanpaRt).toBe(3);
    expect(rts.every((r) => r.total === 0)).toBe(true);
  });
});

describe("buildKebutuhan (Revisi 1 §7.5)", () => {
  it("lists the six needs, most first, ties in PRD order, bars relative to the largest", () => {
    expect(
      buildKebutuhan([
        { kebutuhan: "pangan", jumlah: 2 },
        { kebutuhan: "kesehatan", jumlah: 4 },
        { kebutuhan: "sosial", jumlah: 2 },
        { kebutuhan: "lain", jumlah: 9 },
      ]),
    ).toEqual([
      { value: "kesehatan", label: "Kesehatan/obat", jumlah: 4, persen: 100 },
      { value: "pangan", label: "Pangan", jumlah: 2, persen: 50 },
      { value: "sosial", label: "Sosial/emosional", jumlah: 2, persen: 50 },
      { value: "pendampingan", label: "Pendampingan", jumlah: 0, persen: 0 },
      { value: "transportasi", label: "Transportasi", jumlah: 0, persen: 0 },
      { value: "rumah", label: "Rumah/lingkungan", jumlah: 0, persen: 0 },
    ]);
  });

  it("gives empty bars when nobody has a need", () => {
    expect(buildKebutuhan([]).every((k) => k.persen === 0 && k.jumlah === 0)).toBe(true);
  });
});
