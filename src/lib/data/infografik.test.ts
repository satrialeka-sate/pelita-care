import { describe, expect, it } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";
import { getInfografikLansia, getLamaKunjungan } from "./infografik";

const RINGKASAN = { total: 7, p1: 2, p2: 1, tinggal_sendiri: 1 };

describe("getInfografikLansia (Revisi 1 §7.2: counts from database views only)", () => {
  it("reads the four aggregate views", async () => {
    const sebaran = [{ rt: "01", prioritas: "P1", jumlah: 1 }];
    const kebutuhan = [{ kebutuhan: "pangan", jumlah: 2 }];
    const demografi = [{ dimensi: "usia", kategori: "60-69", jumlah: 3 }];
    const { db, queries, callsOf } = fakeSupabase(
      { data: RINGKASAN },
      { data: sebaran },
      { data: kebutuhan },
      { data: demografi },
    );
    await expect(getInfografikLansia(db)).resolves.toEqual({ ringkasan: RINGKASAN, sebaran, kebutuhan, demografi });
    expect(queries.map((q) => q.table)).toEqual(["v_ringkasan_lansia", "v_sebaran_rt", "v_kebutuhan", "v_demografi_lansia"]);
    expect(callsOf(3, "select")).toEqual([["dimensi, kategori, jumlah"]]);
    expect(callsOf(0, "select")).toEqual([["total, p1, p2, tinggal_sendiri"]]);
    expect(callsOf(0, "single")).toEqual([[]]);
    expect(callsOf(1, "select")).toEqual([["rt, prioritas, jumlah"]]);
    expect(callsOf(2, "select")).toEqual([["kebutuhan, jumlah"]]);
  });

  it("treats missing rows as empty", async () => {
    const { db } = fakeSupabase({ data: RINGKASAN }, {}, {}, {});
    await expect(getInfografikLansia(db)).resolves.toMatchObject({ sebaran: [], kebutuhan: [], demografi: [] });
  });

  it.each([0, 1, 2, 3])("fails generically when query %i fails", async (i) => {
    const results = [{ data: RINGKASAN }, { data: [] }, { data: [] }, { data: [] }] as object[];
    results[i] = { error: { message: "x" } };
    await expect(getInfografikLansia(fakeSupabase(...results).db)).rejects.toThrow("Data infografik tidak dapat dimuat.");
  });
});

describe("getLamaKunjungan (Revisi 1 §7.6)", () => {
  it("reads active lansia, never visited first, then the longest wait", async () => {
    const row = { id: "x", nama_lengkap: "Siti", rt: "01", prioritas: "P1", hari: null, foto_path: null, foto_thumb_path: null, setuju_difoto: false };
    const { db, queries, callsOf } = fakeSupabase({ data: [row] });
    await expect(getLamaKunjungan(db)).resolves.toEqual([
      { id: "x", nama_lengkap: "Siti", rt: "01", prioritas: "P1", hari: null, setuju_difoto: false, foto_url: null },
    ]);
    expect(queries[0].table).toBe("v_lama_kunjungan");
    expect(callsOf(0, "select")).toEqual([["id, nama_lengkap, rt, prioritas, hari, foto_path, foto_thumb_path, setuju_difoto"]]);
    expect(callsOf(0, "order")).toEqual([
      ["hari", { ascending: false, nullsFirst: true }],
      ["nama_lengkap", { ascending: true }],
    ]);
  });

  it("treats no rows as empty and fails generically", async () => {
    await expect(getLamaKunjungan(fakeSupabase({}).db)).resolves.toEqual([]);
    await expect(getLamaKunjungan(fakeSupabase({ error: { message: "x" } }).db)).rejects.toThrow(
      "Data infografik tidak dapat dimuat.",
    );
  });
});
