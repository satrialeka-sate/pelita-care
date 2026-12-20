import { describe, expect, it } from "vitest";
import { bagiPersen, bagianRt, buildBarisRt, buildJenisKelamin, buildKebutuhan, buildPrioritas, buildUsia, buildUsiaRt } from "./infografik";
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

describe("buildBarisRt (#133; #138: priority bars hold only rated lansia)", () => {
  it("lists every RT with all its lansia, its rated priority segments, the largest rated total, and the rest apart", () => {
    const { rts, maks, belumDinilai, tanpaRt } = buildBarisRt([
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
    expect(rts[0]).toEqual({ rt: "01", jumlah: 0, dinilai: 0, segmen: [] });
    expect(rts[2]).toEqual({
      rt: "03",
      jumlah: 5,
      dinilai: 3,
      segmen: [
        { key: "P1", jumlah: 2 },
        { key: "P4", jumlah: 1 },
      ],
    });
    expect(maks).toBe(3);
    expect(belumDinilai).toBe(2);
    expect(tanpaRt).toBe(3);
  });

  it("has a largest total of 0 when empty", () => {
    expect(buildBarisRt([]).maks).toBe(0);
  });
});

describe("bagianRt (#138: donut of lansia per RT)", () => {
  it("gives every RT its count and share", () => {
    const bagian = bagianRt(buildBarisRt([
      { rt: "01", prioritas: "P1", jumlah: 1 },
      { rt: "02", prioritas: null, jumlah: 3 },
    ]));
    expect(bagian).toHaveLength(ALL_RT.length);
    expect(bagian.slice(0, 3)).toEqual([
      { key: "01", label: "RT 01", jumlah: 1, persen: 25 },
      { key: "02", label: "RT 02", jumlah: 3, persen: 75 },
      { key: "03", label: "RT 03", jumlah: 0, persen: 0 },
    ]);
  });
});

describe("buildUsiaRt (#138: age bands per RT, as shares of the RT)", () => {
  it("lists every RT with the four bands in order, unknown ages and lansia without an RT left out", () => {
    const { rts, tanpaTanggal } = buildUsiaRt([
      { rt: "01", kategori: "60-69", jumlah: 3 },
      { rt: "01", kategori: "90+", jumlah: 1 },
      { rt: "01", kategori: "belum", jumlah: 2 },
      { rt: "10", kategori: "belum", jumlah: 1 },
      { rt: null, kategori: "70-79", jumlah: 5 },
      { rt: "02", kategori: "x", jumlah: 9 },
    ]);
    expect(rts.map((r) => r.rt)).toEqual(ALL_RT);
    expect(rts[0]).toEqual({
      rt: "01",
      total: 4,
      segmen: [
        { key: "60-69", label: "60–69", jumlah: 3, persen: 75 },
        { key: "70-79", label: "70–79", jumlah: 0, persen: 0 },
        { key: "80-89", label: "80–89", jumlah: 0, persen: 0 },
        { key: "90+", label: "90+", jumlah: 1, persen: 25 },
      ],
    });
    expect(rts[1].total).toBe(0);
    expect(tanpaTanggal).toBe(3);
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

  it("splits women and men (#138: Wanita, Pria), shares of those filled in", () => {
    expect(buildJenisKelamin(rows)).toEqual({
      bagian: [
        { key: "P", label: "Wanita", jumlah: 3, persen: 75 },
        { key: "L", label: "Pria", jumlah: 1, persen: 25 },
      ],
      belum: 2,
    });
  });
});

describe("buildKebutuhan (Revisi 1 §7.5; #138: per RT or the whole RW)", () => {
  const rows = [
    { rt: "01", kebutuhan: "pangan", jumlah: 2 },
    { rt: "02", kebutuhan: "kesehatan", jumlah: 3 },
    { rt: null, kebutuhan: "kesehatan", jumlah: 1 },
    { rt: "01", kebutuhan: "sosial", jumlah: 2 },
    { rt: "01", kebutuhan: "lain", jumlah: 9 },
  ];

  it("sums the whole RW, lists the six needs, most first, ties in PRD order, bars relative to the largest", () => {
    expect(buildKebutuhan(rows)).toEqual([
      { value: "kesehatan", label: "Kesehatan/obat", jumlah: 4, persen: 100 },
      { value: "pangan", label: "Pangan", jumlah: 2, persen: 50 },
      { value: "sosial", label: "Sosial/emosional", jumlah: 2, persen: 50 },
      { value: "pendampingan", label: "Pendampingan", jumlah: 0, persen: 0 },
      { value: "transportasi", label: "Transportasi", jumlah: 0, persen: 0 },
      { value: "rumah", label: "Rumah/lingkungan", jumlah: 0, persen: 0 },
    ]);
  });

  it("counts one RT only when asked", () => {
    expect(buildKebutuhan(rows, "01").slice(0, 3).map((k) => [k.value, k.jumlah])).toEqual([
      ["pangan", 2],
      ["sosial", 2],
      ["kesehatan", 0],
    ]);
  });

  it("gives empty bars when nobody has a need", () => {
    expect(buildKebutuhan([]).every((k) => k.persen === 0 && k.jumlah === 0)).toBe(true);
  });
});
