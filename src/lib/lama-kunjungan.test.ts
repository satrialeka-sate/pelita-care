import { describe, expect, it } from "vitest";
import { lamaKategori, ringkasLama } from "./lama-kunjungan";
import { BATAS_KUNJUNGAN } from "./options";

describe("lama kunjungan (Revisi 1 §7.6, limits are a proposal)", () => {
  it("keeps the proposed 15 / 30 day limits in options", () => {
    expect(BATAS_KUNJUNGAN).toEqual({ kuning: 15, merah: 30 });
  });

  it.each([
    [null, "merah"],
    [41, "merah"],
    [31, "merah"],
    [30, "kuning"],
    [15, "kuning"],
    [14, "hijau"],
    [0, "hijau"],
  ] as const)("%s days → %s", (hari, kategori) => {
    expect(lamaKategori(hari)).toBe(kategori);
  });

  it("counts the pills; never visited counts as over 30 days", () => {
    expect(ringkasLama([{ hari: null }, { hari: 60 }, { hari: 30 }, { hari: 14 }, { hari: 7 }])).toEqual({
      merah: 2,
      kuning: 1,
      hijau: 2,
    });
  });
});
