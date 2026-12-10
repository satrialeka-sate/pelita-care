import { describe, expect, it } from "vitest";
import { emptyJadwal } from "@/lib/kunjungan-schema";
import { fakeSupabase } from "@/test/fake-supabase";
import {
  cariLansia,
  countJadwal,
  getJadwal,
  getLansiaPilihan,
  getTanggalBerkunjung,
  JADWAL_COLUMNS,
  PILIHAN_COLUMNS,
  simpanJadwal,
} from "./kunjungan";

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
    await expect(getLansiaPilihan(db, LANSIA)).resolves.toEqual({ ...pilihan, foto_url: null });
    expect(queries[0].table).toBe("v_lansia");
    expect(PILIHAN_COLUMNS).toBe(
      "id, kode, nama_lengkap, rt, prioritas, patokan_rumah, pic_relawan_id, foto_path, foto_thumb_path, setuju_difoto",
    );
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
  it("searches active lansia, P1 first, Belum dinilai last, then A-Z, at most 8", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: [pilihan] });
    await expect(cariLansia(db, "siti")).resolves.toEqual([{ ...pilihan, foto_url: null }]);
    expect(queries[0].table).toBe("v_lansia");
    expect(callsOf(0, "eq")).toEqual([["status", "aktif"]]);
    expect(callsOf(0, "or")).toEqual([["nama_lengkap.ilike.*siti*,nama_panggilan.ilike.*siti*,kode.ilike.*siti*"]]);
    expect(callsOf(0, "order")).toEqual([
      ["prioritas", { ascending: true, nullsFirst: false }],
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

const row = {
  id: KUNJUNGAN,
  tanggal: TODAY,
  jam: "09:00:00",
  jenis: "rutin",
  status: "terjadwal",
  lansia: {
    id: LANSIA,
    nama_lengkap: "Siti Aminah",
    rt: "05",
    prioritas: "P1",
    patokan_rumah: "Sebelah Musholla",
    kontak_darurat: [
      { urutan: 2, no_hp: "081200000002" },
      { urutan: 1, no_hp: "081200000001" },
    ],
  },
  relawan_1: { nama: "Endah" },
  relawan_2: { nama: "Rilki" },
};

describe("getJadwal (PRD 6.3)", () => {
  it("maps rows to cards with the first emergency contact and both volunteers", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: [row] });
    await expect(getJadwal(db, { tanggal: TODAY, tab: "hari" }, TODAY)).resolves.toEqual([
      {
        id: KUNJUNGAN,
        tanggal: TODAY,
        jam: "09:00:00",
        jenis: "rutin",
        status: "terjadwal",
        lansia: {
          id: LANSIA,
          nama_lengkap: "Siti Aminah",
          rt: "05",
          prioritas: "P1",
          patokan_rumah: "Sebelah Musholla",
          telepon: "081200000001",
        },
        relawan: ["Endah", "Rilki"],
      },
    ]);
    expect(queries[0].table).toBe("kunjungan");
    expect(callsOf(0, "select")).toEqual([[JADWAL_COLUMNS]]);
    // Hari ini: every visit of the chosen day except cancelled ones, by time.
    expect(callsOf(0, "eq")).toEqual([["tanggal", TODAY]]);
    expect(callsOf(0, "neq")).toEqual([["status", "dibatalkan"]]);
    expect(callsOf(0, "order")).toEqual([["jam", { ascending: true }]]);
  });

  it("handles a lansia without contacts and a single volunteer", async () => {
    const { db } = fakeSupabase({
      data: [{ ...row, lansia: { ...row.lansia, kontak_darurat: [] }, relawan_2: null }],
    });
    const [item] = await getJadwal(db, { tanggal: TODAY, tab: "hari" }, TODAY);
    expect(item.lansia.telepon).toBeNull();
    expect(item.relawan).toEqual(["Endah"]);
  });

  it("Akan datang: scheduled visits after today, soonest first, at most 50", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getJadwal(db, { tanggal: "2026-11-01", tab: "akan_datang" }, TODAY);
    expect(callsOf(0, "eq")).toEqual([["status", "terjadwal"]]);
    expect(callsOf(0, "gt")).toEqual([["tanggal", TODAY]]);
    expect(callsOf(0, "order")).toEqual([
      ["tanggal", { ascending: true }],
      ["jam", { ascending: true }],
    ]);
    expect(callsOf(0, "limit")).toEqual([[50]]);
  });

  it("Selesai: finished visits, latest first", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getJadwal(db, { tanggal: TODAY, tab: "selesai" }, TODAY);
    expect(callsOf(0, "eq")).toEqual([["status", "selesai"]]);
    expect(callsOf(0, "order")).toEqual([
      ["tanggal", { ascending: false }],
      ["jam", { ascending: false }],
    ]);
  });

  it("Terlambat: still scheduled with a date before today (rule 8.8, not stored)", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getJadwal(db, { tanggal: TODAY, tab: "terlambat" }, TODAY);
    expect(callsOf(0, "eq")).toEqual([["status", "terjadwal"]]);
    expect(callsOf(0, "lt")).toEqual([["tanggal", TODAY]]);
    expect(callsOf(0, "order")).toEqual([
      ["tanggal", { ascending: true }],
      ["jam", { ascending: true }],
    ]);
  });

  it("returns [] for null data and throws a generic error", async () => {
    await expect(getJadwal(fakeSupabase({ data: null }).db, { tanggal: TODAY, tab: "hari" }, TODAY)).resolves.toEqual([]);
    await expect(
      getJadwal(fakeSupabase({ error: { message: "boom" } }).db, { tanggal: TODAY, tab: "hari" }, TODAY),
    ).rejects.toThrow("Jadwal kunjungan tidak dapat dimuat.");
  });
});

describe("countJadwal (tab counts)", () => {
  it("counts with the tab's filters without loading rows", async () => {
    const { db, callsOf } = fakeSupabase({ count: 2 });
    await expect(countJadwal(db, { tanggal: TODAY, tab: "terlambat" }, TODAY)).resolves.toBe(2);
    expect(callsOf(0, "select")).toEqual([["id", { count: "exact", head: true }]]);
    expect(callsOf(0, "lt")).toEqual([["tanggal", TODAY]]);
    expect(callsOf(0, "order")).toEqual([]);
  });

  it("treats a missing count as 0 and throws a generic error", async () => {
    await expect(countJadwal(fakeSupabase({ count: null }).db, { tanggal: TODAY, tab: "hari" }, TODAY)).resolves.toBe(0);
    await expect(
      countJadwal(fakeSupabase({ error: { message: "boom" } }).db, { tanggal: TODAY, tab: "hari" }, TODAY),
    ).rejects.toThrow("Jadwal kunjungan tidak dapat dimuat.");
  });
});

describe("getTanggalBerkunjung (dots in the week strip)", () => {
  it("returns each day with a visit once, cancelled visits excluded", async () => {
    const { db, callsOf } = fakeSupabase({
      data: [{ tanggal: "2026-11-16" }, { tanggal: "2026-11-16" }, { tanggal: "2026-11-18" }],
    });
    await expect(getTanggalBerkunjung(db, "2026-11-16", "2026-11-22")).resolves.toEqual(["2026-11-16", "2026-11-18"]);
    expect(callsOf(0, "select")).toEqual([["tanggal"]]);
    expect(callsOf(0, "gte")).toEqual([["tanggal", "2026-11-16"]]);
    expect(callsOf(0, "lte")).toEqual([["tanggal", "2026-11-22"]]);
    expect(callsOf(0, "neq")).toEqual([["status", "dibatalkan"]]);
  });

  it("returns [] for null data and throws a generic error", async () => {
    await expect(getTanggalBerkunjung(fakeSupabase({ data: null }).db, TODAY, TODAY)).resolves.toEqual([]);
    await expect(getTanggalBerkunjung(fakeSupabase({ error: { message: "x" } }).db, TODAY, TODAY)).rejects.toThrow(
      "Jadwal kunjungan tidak dapat dimuat.",
    );
  });
});
