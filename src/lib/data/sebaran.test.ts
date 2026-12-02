import { describe, expect, it } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";
import { getSebaranRt } from "./sebaran";

describe("getSebaranRt (PRD 5.7: aggregates only)", () => {
  it("reads only RT, priority and count from the aggregate view", async () => {
    const rows = [{ rt: "01", prioritas: "P1", jumlah: 2 }];
    const { db, queries, callsOf } = fakeSupabase({ data: rows });
    await expect(getSebaranRt(db)).resolves.toEqual(rows);
    expect(queries[0].table).toBe("v_sebaran_rt");
    expect(callsOf(0, "select")).toEqual([["rt, prioritas, jumlah"]]);
  });

  it("returns an empty list for null data", async () => {
    const { db } = fakeSupabase({ data: null });
    await expect(getSebaranRt(db)).resolves.toEqual([]);
  });

  it("throws a generic DataError", async () => {
    const { db } = fakeSupabase({ error: { code: "42P01", message: "relation v_sebaran_rt does not exist" } });
    await expect(getSebaranRt(db)).rejects.toThrow("Data sebaran tidak dapat dimuat.");
  });
});
