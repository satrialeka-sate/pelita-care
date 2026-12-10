import { describe, expect, it } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";
import { DataError } from "./errors";
import { countActiveByPrioritas, countBelumLengkap, getLansiaDetail, getLansiaList, getLansiaRingkas } from "./lansia";

const row = { id: "b1", kode: "PC-RW03-0001", nama_lengkap: "Siti Aminah", prioritas: "P1" };

describe("getLansiaList (PRD 5.3)", () => {
  it("reads only list columns from v_lansia (usia computed by the view)", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: [row] });
    await expect(getLansiaList(db)).resolves.toEqual([{ ...row, foto_url: null }]);
    expect(queries[0].table).toBe("v_lansia");
    expect(callsOf(0, "select")[0][0]).toBe(
      "id, kode, nama_lengkap, nama_panggilan, usia, rt, prioritas, status, data_lengkap, " +
        "foto_path, foto_thumb_path, setuju_difoto",
    );
  });

  // Revisi 1 §3.1: the list shows each lansia's newest photo as a thumbnail.
  it("signs the thumbnails of the listed lansia, without sending paths", async () => {
    const { db } = fakeSupabase({
      data: [{ ...row, foto_path: "b1/a.jpg", foto_thumb_path: "b1/a_t.jpg", setuju_difoto: true }],
    });
    const createSignedUrls = async () => ({ data: [{ path: "b1/a_t.jpg", signedUrl: "https://x/a", error: null }], error: null });
    (db as unknown as { storage: unknown }).storage = { from: () => ({ createSignedUrls }) };
    await expect(getLansiaList(db)).resolves.toEqual([{ ...row, setuju_difoto: true, foto_url: "https://x/a" }]);
  });

  it("shows only active lansia by default, sorted P1->P4, Belum dinilai, then name A-Z", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getLansiaList(db);
    expect(callsOf(0, "eq")).toEqual([["status", "aktif"]]);
    expect(callsOf(0, "order")).toEqual([
      ["prioritas", { ascending: true, nullsFirst: false }],
      ["nama_lengkap", { ascending: true }],
    ]);
  });

  it("applies priority, RT and search filters together", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getLansiaList(db, { prioritas: "P2", rt: "03", search: "Ahmad" });
    expect(callsOf(0, "eq")).toEqual([
      ["status", "aktif"],
      ["prioritas", "P2"],
      ["rt", "03"],
    ]);
    expect(callsOf(0, "or")[0][0]).toContain("nama_lengkap.ilike.*Ahmad*");
  });

  it("can include every status ('semua')", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getLansiaList(db, { status: "semua" });
    expect(callsOf(0, "eq")).toEqual([]);
  });

  it("skips the search filter when the search has nothing usable", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getLansiaList(db, { search: " ,() " });
    expect(callsOf(0, "or")).toEqual([]);
  });

  it("returns an empty list when the database returns null data", async () => {
    const { db } = fakeSupabase({ data: null });
    await expect(getLansiaList(db)).resolves.toEqual([]);
  });

  // Postgres messages can quote row values (e.g. a NIK); never pass them on.
  it("throws a generic DataError without database details", async () => {
    const { db } = fakeSupabase({
      error: { code: "23505", message: 'Key (nik)=(9999010101450001) already exists' },
    });
    const err = await getLansiaList(db).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(DataError);
    expect((err as DataError).message).toBe("Data lansia tidak dapat dimuat.");
    expect((err as DataError).code).toBe("23505");
    expect(String(err)).not.toContain("9999010101450001");
  });
});

describe("Belum lengkap (Revisi 1 §5.5)", () => {
  it("filters the list on v_lansia.data_lengkap", async () => {
    const { db, callsOf } = fakeSupabase({ data: [] });
    await getLansiaList(db, { belumLengkap: true });
    expect(callsOf(0, "eq")).toEqual([
      ["status", "aktif"],
      ["data_lengkap", false],
    ]);
  });

  it("counts active incomplete lansia head-only", async () => {
    const { db, queries, callsOf } = fakeSupabase({ count: 3 });
    await expect(countBelumLengkap(db)).resolves.toBe(3);
    expect(queries[0].table).toBe("v_lansia");
    expect(callsOf(0, "select")[0]).toEqual(["id", { count: "exact", head: true }]);
    expect(callsOf(0, "eq")).toEqual([
      ["status", "aktif"],
      ["data_lengkap", false],
    ]);
  });

  it("treats a missing count as zero and hides database errors", async () => {
    await expect(countBelumLengkap(fakeSupabase({ count: null }).db)).resolves.toBe(0);
    await expect(countBelumLengkap(fakeSupabase({ error: { message: "boom" } }).db)).rejects.toThrow(
      "Jumlah lansia tidak dapat dimuat.",
    );
  });
});

describe("countActiveByPrioritas (filter chips, rule 8.6)", () => {
  it("counts active lansia per priority with head-only exact counts", async () => {
    const { db, queries, callsOf } = fakeSupabase({ count: 2 }, { count: 1 }, { count: 0 }, { count: 5 });
    await expect(countActiveByPrioritas(db)).resolves.toEqual({ P1: 2, P2: 1, P3: 0, P4: 5 });
    expect(queries).toHaveLength(4);
    expect(callsOf(0, "select")[0]).toEqual(["id", { count: "exact", head: true }]);
    expect(callsOf(3, "eq")).toEqual([
      ["status", "aktif"],
      ["prioritas", "P4"],
    ]);
  });

  // corner case: head requests return count, never rows, so this stays
  // correct above Supabase's 1000-row response limit.
  it("treats a missing count as zero", async () => {
    const { db } = fakeSupabase({ count: null }, { count: 0 }, { count: 0 }, { count: 0 });
    await expect(countActiveByPrioritas(db)).resolves.toMatchObject({ P1: 0 });
  });

  it("throws a DataError if any count fails", async () => {
    const { db } = fakeSupabase({ count: 1 }, { error: { message: "boom" } }, { count: 0 }, { count: 0 });
    await expect(countActiveByPrioritas(db)).rejects.toThrow("Jumlah lansia tidak dapat dimuat.");
  });
});

describe("getLansiaDetail (PRD 5.4)", () => {
  const id = "b0000000-0000-4000-8000-000000000001";
  const lansia = { id, nama_lengkap: "Siti Aminah", pic_relawan_id: "a1" };
  const kontak = [{ urutan: 1, nama: "Agus" }];

  it("returns the profile with contacts (in slot order) and the PIC name", async () => {
    const { db, queries, callsOf } = fakeSupabase(
      { data: lansia },
      { data: kontak },
      { data: { nama: "Rina Kartika" } },
    );
    await expect(getLansiaDetail(db, id)).resolves.toEqual({
      ...lansia,
      kontak,
      picNama: "Rina Kartika",
    });
    expect(queries.map((q) => q.table)).toEqual(["v_lansia", "kontak_darurat", "relawan"]);
    expect(callsOf(1, "order")).toEqual([["urutan", { ascending: true }]]);
    expect(callsOf(2, "eq")).toEqual([["id", "a1"]]);
  });

  it("skips the PIC lookup when no volunteer is assigned", async () => {
    const { db, queries } = fakeSupabase({ data: { ...lansia, pic_relawan_id: null } }, { data: [] });
    await expect(getLansiaDetail(db, id)).resolves.toMatchObject({ picNama: null, kontak: [] });
    expect(queries).toHaveLength(2);
  });

  it("returns null when the lansia does not exist", async () => {
    const { db, queries } = fakeSupabase({ data: null });
    await expect(getLansiaDetail(db, id)).resolves.toBeNull();
    expect(queries).toHaveLength(1);
  });

  // corner case: a malformed id in the URL would make Postgres raise 22P02;
  // treat it as "not found" without touching the database.
  it.each(["abc", "", "../../etc", `${id}x`])("returns null for a malformed id (%j) without a query", async (bad) => {
    const { db, queries } = fakeSupabase();
    await expect(getLansiaDetail(db, bad)).resolves.toBeNull();
    expect(queries).toHaveLength(0);
  });

  it("returns an empty contact list when contacts come back as null", async () => {
    const { db } = fakeSupabase({ data: { ...lansia, pic_relawan_id: null } }, { data: null });
    await expect(getLansiaDetail(db, id)).resolves.toMatchObject({ kontak: [] });
  });

  it("keeps a missing PIC name as null (volunteer deleted)", async () => {
    const { db } = fakeSupabase({ data: lansia }, { data: kontak }, { data: null });
    await expect(getLansiaDetail(db, id)).resolves.toMatchObject({ picNama: null });
  });

  it.each([
    ["profile", [{ error: { message: "x" } }]],
    ["contacts", [{ data: lansia }, { error: { message: "x" } }]],
    ["PIC", [{ data: lansia }, { data: kontak }, { error: { message: "x" } }]],
  ])("throws a DataError when the %s query fails", async (_, results) => {
    const { db } = fakeSupabase(...results);
    await expect(getLansiaDetail(db, id)).rejects.toThrow("Detail lansia tidak dapat dimuat.");
  });
});

describe("getLansiaRingkas (Data Tersimpan, PRD 5.6)", () => {
  const ID = "b0000000-0000-4000-8000-000000000001";

  const lengkap = {
    jenis_kelamin: "P",
    tanggal_lahir: "1945-01-01",
    agama: "islam",
    alamat: "Jl. Contoh 1",
    status_tinggal: "sendiri",
    tingkat_kondisi: "berat",
    alasan_prioritas: "Tinggal sendiri dan terbaring",
  };

  it("reads the summary and what is still missing (Revisi 1 §5.5)", async () => {
    const row = {
      id: ID, nama_lengkap: "Siti", nama_panggilan: null, rt: "05", rw: "03", prioritas: "P1",
      ...lengkap, kontak_darurat: [{ urutan: 1 }],
    };
    const { db, queries, callsOf } = fakeSupabase({ data: row });
    await expect(getLansiaRingkas(db, ID)).resolves.toEqual({
      id: ID, nama_lengkap: "Siti", nama_panggilan: null, rt: "05", rw: "03", prioritas: "P1", kurang: [],
      foto_url: null,
    });
    expect(queries[0].table).toBe("v_lansia");
    expect(callsOf(0, "select")[0][0]).toBe(
      "id, nama_lengkap, nama_panggilan, rt, rw, prioritas, jenis_kelamin, tanggal_lahir, agama, alamat, " +
        "status_tinggal, tingkat_kondisi, alasan_prioritas, kontak_darurat(urutan), " +
        "foto_path, foto_thumb_path, setuju_difoto",
    );
    expect(callsOf(0, "eq")).toEqual([["id", ID]]);
  });

  it("lists the empty fields of a lansia saved with only a name", async () => {
    const row = {
      id: ID, nama_lengkap: "Siti", nama_panggilan: null, rt: null, rw: "03", prioritas: null,
      jenis_kelamin: null, tanggal_lahir: null, alamat: null, status_tinggal: null, tingkat_kondisi: null,
      alasan_prioritas: null, kontak_darurat: null,
    };
    const result = await getLansiaRingkas(fakeSupabase({ data: row }).db, ID);
    expect(result?.kurang).toHaveLength(10);
    expect(result?.kurang[0]).toEqual({ label: "Jenis kelamin", langkah: 1 });
  });

  it("returns null for an unknown or malformed id", async () => {
    await expect(getLansiaRingkas(fakeSupabase({ data: null }).db, ID)).resolves.toBeNull();
    const { db, queries } = fakeSupabase();
    await expect(getLansiaRingkas(db, "bukan-id")).resolves.toBeNull();
    expect(queries).toHaveLength(0);
  });

  it("throws a generic DataError", async () => {
    const { db } = fakeSupabase({ error: { code: "57014", message: "x" } });
    await expect(getLansiaRingkas(db, ID)).rejects.toBeInstanceOf(DataError);
  });
});
