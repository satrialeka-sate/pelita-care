import { describe, expect, it } from "vitest";
import { buildSebaran, type SebaranRow } from "./sebaran";

const rows: SebaranRow[] = [
  { rt: "01", prioritas: "P3", jumlah: 6 },
  { rt: "01", prioritas: "P4", jumlah: 8 },
  { rt: "02", prioritas: "P1", jumlah: 1 },
  { rt: "02", prioritas: "P2", jumlah: 4 },
  { rt: "05", prioritas: "P1", jumlah: 4 },
  { rt: "05", prioritas: "P4", jumlah: 5 },
];

describe("buildSebaran (PRD 5.7)", () => {
  it("always lists RT 01–08 in order, zero-filled", () => {
    const { rts } = buildSebaran([]);
    expect(rts.map((r) => r.rt)).toEqual(["01", "02", "03", "04", "05", "06", "07", "08"]);
    expect(rts[0]).toEqual({ rt: "01", total: 0, counts: { P1: 0, P2: 0, P3: 0, P4: 0 }, belumDinilai: 0, perhatian: null });
  });

  it("sums the counts per RT", () => {
    const { rts } = buildSebaran(rows);
    expect(rts[0]).toMatchObject({ total: 14, counts: { P1: 0, P2: 0, P3: 6, P4: 8 } });
  });

  it("flags P1 = 1 orange and P1 ≥ 2 red", () => {
    const { rts } = buildSebaran(rows);
    expect(rts[0].perhatian).toBeNull();
    expect(rts[1].perhatian).toBe("oranye");
    expect(rts[4].perhatian).toBe("merah");
  });

  it("totals the whole RW per priority", () => {
    expect(buildSebaran(rows).total).toEqual({ P1: 5, P2: 4, P3: 6, P4: 13 });
  });

  // Revisi 1 §5.6
  it("counts lansia without RT apart and 'Belum dinilai' in their RT total", () => {
    const sebaran = buildSebaran([
      ...rows,
      { rt: null, prioritas: "P2", jumlah: 2 },
      { rt: null, prioritas: null, jumlah: 1 },
      { rt: "01", prioritas: null, jumlah: 3 },
    ]);
    expect(sebaran.tanpaRt).toBe(3);
    expect(sebaran.belumDinilai).toBe(4);
    expect(sebaran.rts[0]).toMatchObject({ total: 17, belumDinilai: 3 });
    expect(sebaran.total).toEqual({ P1: 5, P2: 4, P3: 6, P4: 13 });
  });

  it("ignores rows for unknown RTs or priorities (defensive)", () => {
    const odd = [
      { rt: "09", prioritas: "P1", jumlah: 3 },
      { rt: "01", prioritas: "P9", jumlah: 3 },
    ] as SebaranRow[];
    const result = buildSebaran(odd);
    expect(result.total).toEqual({ P1: 0, P2: 0, P3: 0, P4: 0 });
    expect(result.rts.every((r) => r.total === 0)).toBe(true);
  });
});
