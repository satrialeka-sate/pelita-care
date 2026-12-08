import { describe, expect, it } from "vitest";
import { emptyDraft, type LansiaDraft } from "@/lib/lansia-schema";
import { fakeSupabase } from "@/test/fake-supabase";
import { DataError } from "./errors";
import { simpanLansia } from "./simpan-lansia";

const TODAY = "2026-12-02";
const ID = "b0000000-0000-4000-8000-000000000001";

const draft = (overrides: Partial<LansiaDraft> = {}): LansiaDraft => ({
  ...emptyDraft(TODAY),
  nama_lengkap: "Siti Aminah",
  jenis_kelamin: "P",
  tanggal_lahir: "1945-01-01",
  alamat: "Jl. Cempaka Putih Barat No. 1",
  rt: "03",
  status_tinggal: "sendiri",
  kontak_1: { nama: "Rina", hubungan: "Anak", no_hp: "+62 800 2222 0001", terverifikasi: true },
  tingkat_kondisi: "berat",
  prioritas: "P1",
  alasan_prioritas: "Tinggal sendiri dan terbaring",
  setuju_didata: true,
  ...overrides,
});

const saved = { data: { id: ID, kode: "PC-RW03-0009" } };

describe("simpanLansia (PRD 5.5: one transaction, validated on the server)", () => {
  it("validates, then saves the profile and contacts in one RPC call", async () => {
    const { db, queries, callsOf } = fakeSupabase(saved);
    await expect(simpanLansia(db, draft(), { today: TODAY })).resolves.toEqual({
      ok: true,
      id: ID,
      kode: "PC-RW03-0009",
    });

    expect(queries).toHaveLength(1);
    expect(queries[0].table).toBe("rpc:simpan_lansia");
    const [args] = callsOf(0, "args")[0] as [{ p_id: unknown; p_lansia: Record<string, unknown>; p_kontak: unknown }];
    expect(args.p_id).toBeNull();
    expect(args.p_lansia).toMatchObject({ nama_lengkap: "Siti Aminah", rt: "03", nik: null });
    expect(args.p_lansia).not.toHaveProperty("kontak_1");
    expect(args.p_kontak).toEqual([
      { urutan: 1, nama: "Rina", hubungan: "Anak", no_hp: "080022220001", terverifikasi: true },
    ]);
    expect(callsOf(0, "single")).toHaveLength(1);
  });

  it("sends contact 2 as urutan 2 when filled", async () => {
    const { db, callsOf } = fakeSupabase(saved);
    const kontak_2 = { nama: "Budi", hubungan: "Tetangga", no_hp: "080022220002", terverifikasi: false };
    await simpanLansia(db, draft({ kontak_2 }), { today: TODAY });
    const [args] = callsOf(0, "args")[0] as [{ p_kontak: unknown[] }];
    expect(args.p_kontak[1]).toEqual({ urutan: 2, ...kontak_2 });
  });

  // Revisi 1 §5.1 no. 3: contact 1 is optional.
  it("sends no contact rows for a lansia saved with only a name", async () => {
    const { db, callsOf } = fakeSupabase({ data: [{ id: "b1", kode: "PC-RW03-0009" }] });
    await simpanLansia(db, { ...emptyDraft(TODAY), nama_lengkap: "Mbah Darmi" }, { today: TODAY });
    const [args] = callsOf(0, "args")[0] as [{ p_kontak: unknown[] }];
    expect(args.p_kontak).toEqual([]);
  });

  it("updates an existing lansia by id", async () => {
    const { db, callsOf } = fakeSupabase(saved, { data: null });
    await simpanLansia(db, draft(), { id: ID, today: TODAY });
    expect((callsOf(0, "args")[0][0] as { p_id: string }).p_id).toBe(ID);
  });

  // PRD 8.10: withdrawing consent to be photographed removes the stored photo.
  it("looks for photos to remove after an update without photo consent", async () => {
    const { db, queries } = fakeSupabase(saved, { data: { setuju_difoto: false } }, { data: [] }, { data: [] });
    (db as unknown as { storage: unknown }).storage = { from: () => ({ remove: async () => ({ error: null }) }) };
    await simpanLansia(db, draft({ setuju_difoto: false }), { id: ID, today: TODAY });
    expect(queries.map((q) => q.table)).toEqual(["rpc:simpan_lansia", "lansia", "foto_lansia", "rpc:hapus_foto_profil"]);
  });

  it("keeps the photo when consent is given, and never checks on insert", async () => {
    const update = fakeSupabase(saved);
    await simpanLansia(update.db, draft({ setuju_difoto: true }), { id: ID, today: TODAY });
    expect(update.queries).toHaveLength(1);
    const insert = fakeSupabase(saved);
    await simpanLansia(insert.db, draft(), { today: TODAY });
    expect(insert.queries).toHaveLength(1);
  });

  it("returns field errors and does not touch the database when invalid", async () => {
    const { db, queries } = fakeSupabase();
    await expect(
      simpanLansia(db, draft({ nik: "123", prioritas: "P2", alasan_prioritas: "" }), { today: TODAY }),
    ).resolves.toEqual({
      ok: false,
      errors: {
        nik: "NIK harus 16 angka",
        alasan_prioritas: "Isi alasan prioritas (minimal 10 karakter)",
      },
    });
    expect(queries).toHaveLength(0);
  });

  it("treats anything that is not a form as invalid (A03: untrusted input)", async () => {
    const { db, queries } = fakeSupabase();
    const result = await simpanLansia(db, "<script>", { today: TODAY });
    expect(result.ok).toBe(false);
    expect(queries).toHaveLength(0);
  });

  it("rejects a malformed id without querying", async () => {
    const { db, queries } = fakeSupabase();
    await expect(simpanLansia(db, draft(), { id: "1 or 1=1", today: TODAY })).resolves.toEqual({
      ok: false,
      errors: { form: "Data lansia tidak ditemukan." },
    });
    expect(queries).toHaveLength(0);
  });

  it("reports an id that no longer exists as not found", async () => {
    const { db } = fakeSupabase({ error: { code: "P0002", message: "lansia 1234 tidak ditemukan" } });
    await expect(simpanLansia(db, draft(), { id: ID, today: TODAY })).resolves.toEqual({
      ok: false,
      errors: { form: "Data lansia tidak ditemukan." },
    });
  });

  // PRD 9: Postgres messages can quote values (e.g. the NIK); keep only the code.
  it("throws a generic DataError on other database errors", async () => {
    const { db } = fakeSupabase({ error: { code: "23514", message: "nik 9999010101450001 ..." } });
    const error = await simpanLansia(db, draft(), { today: TODAY }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DataError);
    expect(error).toMatchObject({ message: "Data lansia tidak dapat disimpan.", code: "23514" });
    expect(String((error as Error).message)).not.toContain("9999");
  });
});
