import { describe, expect, it } from "vitest";
import { emptyJadwal } from "@/lib/kunjungan-schema";
import { fakeSupabase } from "@/test/fake-supabase";
import { cariLansia, getLansiaPilihan, PILIHAN_COLUMNS, simpanJadwal } from "./kunjungan";

const TODAY = "2026-12-02";
const LANSIA = "b0000000-0000-4000-8000-000000000001";
const ENDAH = "a0000000-0000-4000-8000-000000000001";
const KUNJUNGAN = "d0000000-0000-4000-8000-000000000001";

const pilihan = {
  id: LANSIA,
  kode: "PC-RW03-0001",
  nama_lengkap: "Siti Aminah",
  rt: "05",
  prioritas: "P1",
  patokan_rumah: "Sebelah Musholla Al-Ikhlas",
  pic_relawan_id: ENDAH,
};

describe("getLansiaPilihan (prefill ?lansia=<id>, PRD 6.2)", () => {
  it("loads the card fields of one lansia", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: pilihan });
    await expect(getLansiaPilihan(db, LANSIA)).resolves.toEqual(pilihan);
    expect(queries[0].table).toBe("lansia");
    expect(callsOf(0, "select")).toEqual([[PILIHAN_COLUMNS]]);
    expect(callsOf(0, "eq")).toEqual([["id", LANSIA]]);
    expect(callsOf(0, "maybeSingle")).toEqual([[]]);
  });

  it("returns null without a query for a non-uuid id", async () => {
    const { db, queries } = fakeSupabase();
    await expect(getLansiaPilihan(db, "abc")).resolves.toBeNull();
    expect(queries).toHaveLength(0);
  });

  it("returns null when nothing is found and throws a generic error on failure", async () => {
    await expect(getLansiaPilihan(fakeSupabase({ data: null }).db, LANSIA)).resolves.toBeNull();
    await expect(
      getLansiaPilihan(fakeSupabase({ error: { message: "boom" } }).db, LANSIA),
    ).rejects.toThrow("Data lansia tidak dapat dimuat.");
  });
});

describe("cariLansia (lansia search in the schedule form)", () => {
  it("searches active lansia, P1 first then A-Z, at most 8", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: [pilihan] });
    await expect(cariLansia(db, "siti")).resolves.toEqual([pilihan]);
    expect(queries[0].table).toBe("lansia");
    expect(callsOf(0, "eq")).toEqual([["status", "aktif"]]);
    expect(callsOf(0, "or")).toEqual([["nama_lengkap.ilike.*siti*,nama_panggilan.ilike.*siti*,kode.ilike.*siti*"]]);
    expect(callsOf(0, "order")).toEqual([
      ["prioritas", { ascending: true }],
      ["nama_lengkap", { ascending: true }],
    ]);
    expect(callsOf(0, "limit")).toEqual([[8]]);
  });

  it("does not query for empty or filter-only text [OWASP A03:2021]", async () => {
    const { db, queries } = fakeSupabase();
    await expect(cariLansia(db, " ,() ")).resolves.toEqual([]);
    expect(queries).toHaveLength(0);
  });

  it("returns [] for null data and throws a generic error on failure", async () => {
    await expect(cariLansia(fakeSupabase({ data: null }).db, "siti")).resolves.toEqual([]);
    await expect(cariLansia(fakeSupabase({ error: { message: "boom" } }).db, "siti")).rejects.toThrow(
      "Data lansia tidak dapat dimuat.",
    );
  });
});

describe("simpanJadwal (PRD 6.2)", () => {
  const draft = {
    ...emptyJadwal(TODAY),
    lansia_id: LANSIA,
    jam: "09:00",
    rencana_kegiatan: ["ngobrol"],
    relawan_1_id: ENDAH,
  };

  it("validates on the server and inserts only allow-listed fields", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: { id: KUNJUNGAN, tanggal: TODAY } });
    const result = await simpanJadwal(db, { ...draft, status: "selesai" }, TODAY);
    expect(result).toEqual({ ok: true, id: KUNJUNGAN, tanggal: TODAY });
    expect(queries[0].table).toBe("kunjungan");
    expect(callsOf(0, "insert")).toEqual([
      [
        {
          lansia_id: LANSIA,
          tanggal: TODAY,
          jam: "09:00",
          jenis: "rutin",
          rencana_kegiatan: ["ngobrol"],
          relawan_1_id: ENDAH,
          relawan_2_id: null,
          pengingat: [],
          catatan_relawan: null,
        },
      ],
    ]);
    expect(callsOf(0, "select")).toEqual([["id, tanggal"]]);
  });

  it("returns field errors without touching the database", async () => {
    const { db, queries } = fakeSupabase();
    const result = await simpanJadwal(db, { ...draft, jam: "" }, TODAY);
    expect(result).toEqual({ ok: false, errors: { jam: "Pilih jam kunjungan" } });
    expect(queries).toHaveLength(0);
  });

  it("rejects input that is not an object", async () => {
    const result = await simpanJadwal(fakeSupabase().db, "drop table", TODAY);
    expect(result.ok).toBe(false);
  });

  it("reports a missing lansia or relawan (foreign key) as a form error", async () => {
    const { db } = fakeSupabase({ error: { code: "23503", message: "violates fk ... Siti" } });
    await expect(simpanJadwal(db, draft, TODAY)).resolves.toEqual({
      ok: false,
      errors: { form: "Lansia atau relawan tidak ditemukan." },
    });
  });

  it("throws a generic error for other failures", async () => {
    const { db } = fakeSupabase({ error: { code: "08006", message: "connection lost" } });
    await expect(simpanJadwal(db, draft, TODAY)).rejects.toThrow("Jadwal tidak dapat disimpan.");
  });
});
