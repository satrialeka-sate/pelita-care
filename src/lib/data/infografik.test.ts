import { describe, expect, it } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";
import { getInfografikLansia } from "./infografik";

const RINGKASAN = { total: 7, p1: 2, p2: 1, tinggal_sendiri: 1 };

describe("getInfografikLansia (Revisi 1 §7.2: counts from database views only)", () => {
  it("reads the three aggregate views", async () => {
    const sebaran = [{ rt: "01", prioritas: "P1", jumlah: 1 }];
    const kebutuhan = [{ kebutuhan: "pangan", jumlah: 2 }];
    const { db, queries, callsOf } = fakeSupabase({ data: RINGKASAN }, { data: sebaran }, { data: kebutuhan });
    await expect(getInfografikLansia(db)).resolves.toEqual({ ringkasan: RINGKASAN, sebaran, kebutuhan });
    expect(queries.map((q) => q.table)).toEqual(["v_ringkasan_lansia", "v_sebaran_rt", "v_kebutuhan"]);
    expect(callsOf(0, "select")).toEqual([["total, p1, p2, tinggal_sendiri"]]);
    expect(callsOf(0, "single")).toEqual([[]]);
    expect(callsOf(1, "select")).toEqual([["rt, prioritas, jumlah"]]);
    expect(callsOf(2, "select")).toEqual([["kebutuhan, jumlah"]]);
  });

  it("treats missing rows as empty", async () => {
    const { db } = fakeSupabase({ data: RINGKASAN }, {}, {});
    await expect(getInfografikLansia(db)).resolves.toMatchObject({ sebaran: [], kebutuhan: [] });
  });

  it.each([0, 1, 2])("fails generically when query %i fails", async (i) => {
    const results = [{ data: RINGKASAN }, { data: [] }, { data: [] }] as object[];
    results[i] = { error: { message: "x" } };
    await expect(getInfografikLansia(fakeSupabase(...results).db)).rejects.toThrow("Data infografik tidak dapat dimuat.");
  });
});
