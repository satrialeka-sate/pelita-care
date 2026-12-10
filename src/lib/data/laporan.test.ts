import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyLaporan } from "@/lib/laporan-schema";
import { fakeSupabase, type QueryResult } from "@/test/fake-supabase";
import { getFotoUrl } from "./foto";
import {
  getLaporan,
  LAPORAN_COLUMNS,
  mintaUploadFotoKunjungan,
  simpanFotoKunjungan,
  simpanLaporan,
} from "./laporan";

vi.mock("./foto", async (original) => ({
  ...(await original<typeof import("./foto")>()),
  getFotoUrl: vi.fn(async (_db: unknown, path: string | null) => (path ? `https://signed/${path}` : null)),
}));

const ID = "d0000000-0000-4000-8000-000000000001";
const LANSIA = "b0000000-0000-4000-8000-000000000001";
const TODAY = "2026-12-02";
const FILE = "c0000000-0000-4000-8000-000000000001.jpg";
const THUMB_FILE = "c0000000-0000-4000-8000-000000000001_t.jpg";
const PATH = `kunjungan/${ID}/${FILE}`;

const row = {
  id: ID,
  tanggal: TODAY,
  jam: "09:00:00",
  status: "terjadwal",
  rencana_kegiatan: ["ngobrol"],
  kehadiran: null,
  kondisi: null,
  kegiatan_dilakukan: [],
  tekanan_darah: null,
  gula_darah: null,
  kebutuhan_baru: [],
  rekomendasi_prioritas: null,
  catatan_laporan: null,
  foto_lansia: [{ path: PATH }],
  lansia: { id: LANSIA, nama_lengkap: "Siti Aminah", prioritas: "P1", setuju_difoto: true },
  relawan_1: { nama: "Endah" },
  relawan_2: null,
};

describe("getLaporan (PRD 6.4)", () => {
  beforeEach(() => vi.mocked(getFotoUrl).mockClear());

  it("loads the visit, its lansia, volunteers and a signed photo URL", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: row });
    const laporan = await getLaporan(db, ID);
    expect(queries[0].table).toBe("kunjungan");
    expect(callsOf(0, "select")).toEqual([[LAPORAN_COLUMNS]]);
    expect(callsOf(0, "eq")).toEqual([["id", ID]]);
    expect(laporan).toMatchObject({
      id: ID,
      status: "terjadwal",
      foto_url: `https://signed/${PATH}`,
      relawan: ["Endah"],
      lansia: { nama_lengkap: "Siti Aminah", setuju_difoto: true },
    });
    expect(laporan).not.toHaveProperty("foto_lansia");
  });

  // Revisi 1 §6.6: "Lihat Laporan" tells "no photo" from "pushed out of the gallery".
  it("says whether the report ever had a photo", async () => {
    expect(LAPORAN_COLUMNS).toContain("ada_foto");
    const { db } = fakeSupabase({ data: { ...row, status: "selesai", ada_foto: true, foto_lansia: [] } });
    await expect(getLaporan(db, ID)).resolves.toMatchObject({ ada_foto: true, foto_url: null, galeriPenuh: null });
  });

  // Revisi 1 §6.1 no. 4 / §6.6: warn before a new report photo pushes the oldest out.
  it("gives the oldest photo date when a new report photo would push it out", async () => {
    const nine = Array.from({ length: 9 }, (_, i) => ({ tanggal_foto: `2026-10-0${i + 1}`, kunjungan_id: null }));
    const { db, queries, callsOf } = fakeSupabase({ data: { ...row, foto_lansia: [] } }, { data: nine });
    await expect(getLaporan(db, ID)).resolves.toMatchObject({ galeriPenuh: "2026-10-01" });
    expect(queries[1].table).toBe("foto_lansia");
    expect(callsOf(1, "select")).toEqual([["tanggal_foto, kunjungan_id"]]);
    expect(callsOf(1, "eq")).toEqual([["lansia_id", LANSIA]]);
    expect(callsOf(1, "order")).toEqual([
      ["created_at", { ascending: true }],
      ["id", { ascending: true }],
    ]);
  });

  it("does not warn when the gallery has room or the report only replaces its own photo", async () => {
    const eight = Array.from({ length: 8 }, () => ({ tanggal_foto: "2026-10-01", kunjungan_id: null }));
    await expect(
      getLaporan(fakeSupabase({ data: row }, { data: eight }).db, ID),
    ).resolves.toMatchObject({ galeriPenuh: null });
    const withOwn = [...eight, { tanggal_foto: TODAY, kunjungan_id: ID }];
    await expect(
      getLaporan(fakeSupabase({ data: row }, { data: withOwn }).db, ID),
    ).resolves.toMatchObject({ galeriPenuh: null });
  });

  it("skips the gallery check for sent reports and without consent, and fails generically", async () => {
    const sent = fakeSupabase({ data: { ...row, status: "selesai" } });
    await getLaporan(sent.db, ID);
    expect(sent.queries).toHaveLength(1);
    const noConsent = fakeSupabase({ data: { ...row, lansia: { ...row.lansia, setuju_difoto: false } } });
    await getLaporan(noConsent.db, ID);
    expect(noConsent.queries).toHaveLength(1);
    await expect(
      getLaporan(fakeSupabase({ data: row }, { error: { message: "x" } }).db, ID),
    ).rejects.toThrow("Laporan kunjungan tidak dapat dimuat.");
  });

  // Revisi 1 §3.1: the report header shows the lansia's newest photo.
  it("reads the lansia from v_lansia for its profile photo, without sending the path", async () => {
    expect(LAPORAN_COLUMNS).toContain(
      "lansia:v_lansia!lansia_id(id, nama_lengkap, prioritas, setuju_difoto, foto_path, foto_thumb_path)",
    );
    const { db } = fakeSupabase({ data: row });
    const laporan = await getLaporan(db, ID);
    expect(laporan?.lansia).toEqual({
      id: LANSIA,
      nama_lengkap: "Siti Aminah",
      prioritas: "P1",
      setuju_difoto: true,
      foto_url: null,
    });
  });

  it("lists both volunteers", async () => {
    const { db } = fakeSupabase({ data: { ...row, relawan_2: { nama: "Rilki" }, foto_lansia: [] } });
    await expect(getLaporan(db, ID)).resolves.toMatchObject({ relawan: ["Endah", "Rilki"], foto_url: null });
  });

  it("returns null for a bad id, a missing or a cancelled visit", async () => {
    const empty = fakeSupabase();
    await expect(getLaporan(empty.db, "x")).resolves.toBeNull();
    expect(empty.queries).toHaveLength(0);
    await expect(getLaporan(fakeSupabase({ data: null }).db, ID)).resolves.toBeNull();
    await expect(getLaporan(fakeSupabase({ data: { ...row, status: "dibatalkan" } }).db, ID)).resolves.toBeNull();
  });

  it("throws a generic error", async () => {
    await expect(getLaporan(fakeSupabase({ error: { message: "boom" } }).db, ID)).rejects.toThrow(
      "Laporan kunjungan tidak dapat dimuat.",
    );
  });
});

describe("simpanLaporan (Simpan Draf / Kirim Laporan)", () => {
  const valid = { ...emptyLaporan({ rencana_kegiatan: ["ngobrol"] }), kehadiran: "bertemu", kondisi: "baik" };

  it("sends through kirim_laporan in one transaction", async () => {
    const { db, queries, callsOf } = fakeSupabase({ data: { id: ID } });
    await expect(simpanLaporan(db, ID, { ...valid, status: "x" }, { kirim: true, today: TODAY })).resolves.toEqual({
      ok: true,
      id: ID,
    });
    expect(queries[0].table).toBe("rpc:kirim_laporan");
    expect(callsOf(0, "args")).toEqual([
      [
        {
          p_id: ID,
          p_laporan: {
            kehadiran: "bertemu",
            kondisi: "baik",
            kegiatan_dilakukan: ["ngobrol"],
            tekanan_darah: null,
            gula_darah: null,
            kebutuhan_baru: [],
            rekomendasi_prioritas: "tetap",
            catatan_laporan: null,
          },
          p_kirim: true,
          p_today: TODAY,
        },
      ],
    ]);
  });

  it("saves an incomplete draft", async () => {
    const { db, callsOf } = fakeSupabase({ data: { id: ID } });
    const result = await simpanLaporan(db, ID, { ...valid, kehadiran: "" }, { kirim: false, today: TODAY });
    expect(result.ok).toBe(true);
    expect(callsOf(0, "args")[0][0]).toMatchObject({ p_kirim: false, p_laporan: { kehadiran: null } });
  });

  it("returns field errors without calling the database", async () => {
    const { db, queries } = fakeSupabase();
    await expect(simpanLaporan(db, ID, { ...valid, kehadiran: "" }, { kirim: true, today: TODAY })).resolves.toEqual({
      ok: false,
      errors: { kehadiran: "Pilih kehadiran" },
    });
    await expect(simpanLaporan(db, "x", valid, { kirim: true, today: TODAY })).resolves.toEqual({
      ok: false,
      errors: { form: "Laporan ini sudah dikirim atau tidak ditemukan." },
    });
    expect(queries).toHaveLength(0);
  });

  it.each([
    ["P0002", "Laporan ini sudah dikirim atau tidak ditemukan."],
    ["PC001", "Laporan baru bisa dikirim mulai hari kunjungan."],
  ])("turns database code %s into a form message", async (code, message) => {
    const { db } = fakeSupabase({ error: { code, message: "raw" } });
    await expect(simpanLaporan(db, ID, valid, { kirim: true, today: TODAY })).resolves.toEqual({
      ok: false,
      errors: { form: message },
    });
  });

  it("throws a generic error otherwise", async () => {
    await expect(
      simpanLaporan(fakeSupabase({ error: { code: "08006", message: "x" } }).db, ID, valid, { kirim: true, today: TODAY }),
    ).rejects.toThrow("Laporan tidak dapat disimpan.");
    await expect(
      simpanLaporan(fakeSupabase({ data: null }).db, ID, valid, { kirim: true, today: TODAY }),
    ).rejects.toThrow("Laporan tidak dapat disimpan.");
  });
});

type Storage = {
  upload?: { data: { signedUrl: string } | null; error: { message: string } | null };
  list?: { data: Array<{ name: string }> | null; error: { message: string } | null };
};

function withStorage(results: QueryResult[], storage: Storage = {}) {
  const fake = fakeSupabase(...results);
  const bucket = {
    createSignedUploadUrl: vi.fn(async () => storage.upload ?? { data: { signedUrl: "https://x/up" }, error: null }),
    list: vi.fn(async () => storage.list ?? { data: [{ name: FILE }, { name: THUMB_FILE }], error: null }),
    remove: vi.fn(async () => ({ error: null })),
  };
  const from = vi.fn(() => bucket);
  (fake.db as unknown as { storage: unknown }).storage = { from };
  return { ...fake, from, bucket };
}

const state = (overrides: object = {}) => ({
  data: { status: "terjadwal", tanggal: TODAY, lansia_id: LANSIA, lansia: { setuju_difoto: true }, ...overrides },
});

describe("mintaUploadFotoKunjungan (server picks the path, consent required)", () => {
  it("signs a random JPEG path and its thumbnail in the visit's folder", async () => {
    const { db, from, bucket } = withStorage([state()]);
    const result = await mintaUploadFotoKunjungan(db, ID);
    expect(result).toMatchObject({ ok: true, signedUrl: "https://x/up", thumbSignedUrl: "https://x/up" });
    const path = (result as { path: string }).path;
    expect(path).toMatch(new RegExp(`^kunjungan/${ID}/[0-9a-f-]{36}\\.jpg$`));
    expect(from).toHaveBeenCalledWith("foto-lansia");
    expect(bucket.createSignedUploadUrl).toHaveBeenNthCalledWith(1, path);
    expect(bucket.createSignedUploadUrl).toHaveBeenNthCalledWith(2, path.replace(/\.jpg$/, "_t.jpg"));
  });

  it("refuses bad ids, missing or sent visits, and no consent", async () => {
    await expect(mintaUploadFotoKunjungan(withStorage([]).db, "x")).resolves.toEqual({
      ok: false,
      error: "Data kunjungan tidak ditemukan.",
    });
    await expect(mintaUploadFotoKunjungan(withStorage([{ data: null }]).db, ID)).resolves.toEqual({
      ok: false,
      error: "Data kunjungan tidak ditemukan.",
    });
    await expect(
      mintaUploadFotoKunjungan(withStorage([state({ status: "selesai" })]).db, ID),
    ).resolves.toEqual({ ok: false, error: "Laporan ini sudah dikirim." });
    await expect(
      mintaUploadFotoKunjungan(withStorage([state({ lansia: { setuju_difoto: false } })]).db, ID),
    ).resolves.toEqual({ ok: false, error: "Foto hanya boleh diunggah bila lansia setuju difoto" });
  });

  it("throws when storage cannot sign, or the state cannot be read", async () => {
    await expect(
      mintaUploadFotoKunjungan(withStorage([state()], { upload: { data: null, error: { message: "x" } } }).db, ID),
    ).rejects.toThrow("Foto gagal diunggah.");
    await expect(
      mintaUploadFotoKunjungan(withStorage([{ error: { message: "x" } }]).db, ID),
    ).rejects.toThrow("Data foto tidak dapat dimuat.");
  });
});

describe("simpanFotoKunjungan [OWASP A01:2021]", () => {
  it("adds an issued, uploaded path to the gallery and removes the report's previous photo", async () => {
    const lama = `kunjungan/${ID}/lama.jpg`;
    const { db, bucket, queries, callsOf } = withStorage([state(), { data: [{ path: lama, thumb_path: null }] }]);
    await expect(simpanFotoKunjungan(db, ID, PATH)).resolves.toEqual({ ok: true });
    expect(callsOf(0, "select")).toEqual([["status, tanggal, lansia_id, lansia:lansia_id(setuju_difoto)"]]);
    expect(bucket.list).toHaveBeenCalledWith(`kunjungan/${ID}`, { search: "c0000000-0000-4000-8000-000000000001" });
    expect(queries[1].table).toBe("rpc:tambah_foto_lansia");
    expect(callsOf(1, "args")).toEqual([
      [{ p_lansia_id: LANSIA, p_path: PATH, p_thumb_path: `kunjungan/${ID}/${THUMB_FILE}`, p_tanggal: TODAY, p_kunjungan_id: ID }],
    ]);
    expect(bucket.remove).toHaveBeenCalledWith([lama]);
  });

  it("keeps the file when the same path is recorded again", async () => {
    const { db, bucket } = withStorage([state(), { data: [{ path: PATH, thumb_path: null }] }]);
    await simpanFotoKunjungan(db, ID, PATH);
    expect(bucket.remove).not.toHaveBeenCalled();
  });

  it.each([
    `kunjungan/b0000000-0000-4000-8000-000000000009/${FILE}`,
    `${ID}/${FILE}`,
    `kunjungan/${ID}/../x.jpg`,
    `kunjungan/${ID}/${FILE}.exe`,
    `kunjungan/${ID}/${THUMB_FILE}`,
    `kunjungan/${ID}/c0000000-0000-4000-8000-000000000001.png`,
  ])("refuses a path the server did not issue for this visit: %s", async (path) => {
    const { db, queries } = withStorage([]);
    await expect(simpanFotoKunjungan(db, ID, path)).resolves.toEqual({ ok: false, error: "Foto tidak valid." });
    expect(queries).toHaveLength(0);
  });

  it("refuses bad ids, sent visits, missing uploads and no consent", async () => {
    await expect(simpanFotoKunjungan(withStorage([]).db, "x", PATH)).resolves.toMatchObject({ ok: false });
    await expect(simpanFotoKunjungan(withStorage([{ data: null }]).db, ID, PATH)).resolves.toEqual({
      ok: false,
      error: "Data kunjungan tidak ditemukan.",
    });
    await expect(simpanFotoKunjungan(withStorage([state({ status: "selesai" })]).db, ID, PATH)).resolves.toEqual({
      ok: false,
      error: "Laporan ini sudah dikirim.",
    });
    await expect(
      simpanFotoKunjungan(withStorage([state({ lansia: { setuju_difoto: false } })]).db, ID, PATH),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      simpanFotoKunjungan(withStorage([state()], { list: { data: [], error: null } }).db, ID, PATH),
    ).resolves.toEqual({ ok: false, error: "Foto gagal diunggah." });
    await expect(
      simpanFotoKunjungan(withStorage([state()], { list: { data: [{ name: FILE }], error: null } }).db, ID, PATH),
    ).resolves.toEqual({ ok: false, error: "Foto gagal diunggah." });
    await expect(
      simpanFotoKunjungan(withStorage([state()], { list: { data: null, error: { message: "x" } } }).db, ID, PATH),
    ).resolves.toEqual({ ok: false, error: "Foto gagal diunggah." });
  });

  it("throws when the path cannot be saved", async () => {
    await expect(
      simpanFotoKunjungan(withStorage([state(), { error: { message: "x" } }]).db, ID, PATH),
    ).rejects.toThrow("Foto tidak dapat disimpan.");
  });
});
