import { describe, expect, it } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";
import { getActiveRelawan } from "./relawan";

describe("getActiveRelawan (PIC select, PRD 7 no. 44)", () => {
  it("lists only active volunteers, A-Z, with id and name only", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: [{ id: "a1", nama: "Budi" }] });
    await expect(getActiveRelawan(db)).resolves.toEqual([{ id: "a1", nama: "Budi" }]);
    expect(queries[0].table).toBe("relawan");
    expect(callsOf(0, "select")).toEqual([["id, nama"]]);
    expect(callsOf(0, "eq")).toEqual([["aktif", true]]);
    expect(callsOf(0, "order")).toEqual([["nama", { ascending: true }]]);
  });

  it("returns an empty list for null data", async () => {
    const { db } = fakeSupabase({ data: null });
    await expect(getActiveRelawan(db)).resolves.toEqual([]);
  });

  it("throws a generic DataError", async () => {
    const { db } = fakeSupabase({ error: { message: "connection refused 10.0.0.1" } });
    await expect(getActiveRelawan(db)).rejects.toThrow("Data relawan tidak dapat dimuat.");
  });
});
