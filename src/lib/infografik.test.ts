import { describe, expect, it } from "vitest";
import { bagiPersen, buildBarisRt, buildJenisKelamin, buildKebutuhan, buildPrioritas, buildUsia } from "./infografik";
import { RT } from "./options";

const ALL_RT = RT.map((r) => r.value);

describe("bagiPersen (shares that always add up to 100)", () => {
  it("rounds by largest remainder", () => {
    expect(bagiPersen([1, 1, 1])).toEqual([34, 33, 33]);
    expect(bagiPersen([15, 9, 9, 35, 117])).toEqual([8, 5, 5, 19, 63]);
  });

  it("gives zeros for an empty whole", () => {
    expect(bagiPersen([0, 0])).toEqual([0, 0]);
  });
});

describe("buildPrioritas (#133: donut of the priority split)", () => {
  it("sums every RT, keeps P1 → P4 → not rated, ignores unknown priorities", () => {
    expect(
      buildPrioritas([
        { rt: "01", prioritas: "P1", jumlah: 2 },
        { rt: "03", prioritas: "P1", jumlah: 1 },
        { rt: null, prioritas: "P4", jumlah: 1 },
        { rt: "02", prioritas: null, jumlah: 4 },
        { rt: "02", prioritas: "P9", jumlah: 5 },
      ]),
    ).toEqual([
      { key: "P1", label: "P1 Sangat Tinggi", jumlah: 3, persen: 38 },
      { key: "P2", label: "P2 Tinggi", jumlah: 0, persen: 0 },
      { key: "P3", label: "P3 Sedang", jumlah: 0, persen: 0 },
      { key: "P4", label: "P4 Pantau Rutin", jumlah: 1, persen: 12 },
      { key: "belum", label: "Belum dinilai", jumlah: 4, persen: 50 },
    ]);
  });
});

describe("buildBarisRt (#133: one stacked bar per RT)", () => {
  it("lists every RT with its priority segments, the largest total, and lansia without an RT", () => {
    const { rts, maks, tanpaRt } = buildBarisRt([
      { rt: "03", prioritas: "P4", jumlah: 1 },
      { rt: "03", prioritas: null, jumlah: 2 },
      { rt: "03", prioritas: "P1", jumlah: 2 },
      { rt: "05", prioritas: "P2", jumlah: 1 },
      { rt: null, prioritas: "P1", jumlah: 2 },
      { rt: null, prioritas: null, jumlah: 1 },
      { rt: "11", prioritas: "P1", jumlah: 4 },
      { rt: "01", prioritas: "P9", jumlah: 4 },
    ]);
    expect(rts.map((r) => r.rt)).toEqual(ALL_RT);
    expect(rts[0]).toEqual({ rt: "01", total: 0, segmen: [] });
    expect(rts[2]).toEqual({
      rt: "03",
      total: 5,
      segmen: [
        { key: "P1", jumlah: 2 },
        { key: "P4", jumlah: 1 },
        { key: "belum", jumlah: 2 },
      ],
    });
    expect(maks).toBe(5);
    expect(tanpaRt).toBe(3);
  });

  it("has a largest total of 0 when empty", () => {
    expect(buildBarisRt([]).maks).toBe(0);
  });
});

describe("buildUsia and buildJenisKelamin (#133: v_demografi_lansia)", () => {
  const rows = [
    { dimensi: "usia", kategori: "60-69", jumlah: 2 },
    { dimensi: "usia", kategori: "80-89", jumlah: 6 },
    { dimensi: "usia", kategori: "belum", jumlah: 1 },
    { dimensi: "usia", kategori: "x", jumlah: 9 },
    { dimensi: "jenis_kelamin", kategori: "P", jumlah: 3 },
    { dimensi: "jenis_kelamin", kategori: "L", jumlah: 1 },
    { dimensi: "jenis_kelamin", kategori: "belum", jumlah: 2 },
  ];

  it("keeps the age bands in order, columns relative to the largest", () => {
    expect(buildUsia(rows)).toEqual({
      kelompok: [
        { key: "60-69", label: "60–69", jumlah: 2, persen: 33 },
        { key: "70-79", label: "70–79", jumlah: 0, persen: 0 },
        { key: "80-89", label: "80–89", jumlah: 6, persen: 100 },
        { key: "90+", label: "90+", jumlah: 0, persen: 0 },
      ],
      tanpaTanggal: 1,
    });
    expect(buildUsia([]).kelompok.every((k) => k.persen === 0)).toBe(true);
  });

  it("splits women and men, shares of those filled in", () => {
    expect(buildJenisKelamin(rows)).toEqual({
      bagian: [
        { key: "P", label: "Perempuan", jumlah: 3, persen: 75 },
        { key: "L", label: "Laki-laki", jumlah: 1, persen: 25 },
      ],
      belum: 2,
    });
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
