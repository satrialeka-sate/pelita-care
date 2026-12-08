import { describe, expect, it, vi } from "vitest";
import { fakeSupabase, type QueryResult } from "@/test/fake-supabase";
import { DataError } from "./errors";
import { hapusFileFoto, hapusFoto, hapusFotoTanpaPersetujuan, mintaUploadFoto, simpanFoto } from "./foto";

const ID = "b0000000-0000-4000-8000-000000000001";
const FILE = "c0000000-0000-4000-8000-000000000001.jpg";
const NEW_PATH = `${ID}/${FILE}`;
const THUMB_FILE = "c0000000-0000-4000-8000-000000000001_t.jpg";
const OLD_PATH = `${ID}/lama.jpg`;
const TODAY = "2026-12-02";

type StorageResults = {
  upload?: { data: { signedUrl: string } | null; error: { message: string } | null };
  list?: { data: Array<{ name: string }> | null; error: { message: string } | null };
  remove?: Array<{ error: { message: string } | null }>;
};

/** fakeSupabase for table queries plus a recording Storage double. */
function withStorage(results: QueryResult[], storage: StorageResults = {}) {
  const fake = fakeSupabase(...results);
  const bucket = {
    createSignedUploadUrl: vi.fn(
      async () => storage.upload ?? { data: { signedUrl: "https://x/upload?token=t" }, error: null },
    ),
    list: vi.fn(async () => storage.list ?? { data: [{ name: FILE }, { name: THUMB_FILE }], error: null }),
    remove: vi.fn(async () => (storage.remove ? storage.remove.shift() : undefined) ?? { error: null }),
  };
  const from = vi.fn(() => bucket);
  (fake.db as unknown as { storage: unknown }).storage = { from };
  return { ...fake, from, bucket };
}

const pathOf = (result: unknown) => (result as { path: string }).path;
const NEW_THUMB = `${ID}/${THUMB_FILE}`;

describe("mintaUploadFoto (server picks the paths, consent required)", () => {
  it("returns signed upload URLs for a JPEG photo and its thumbnail in the lansia's folder", async () => {
    const { db, from, bucket, callsOf } = withStorage([{ data: { setuju_difoto: true } }]);
    bucket.createSignedUploadUrl
      .mockResolvedValueOnce({ data: { signedUrl: "https://x/utama" }, error: null })
      .mockResolvedValueOnce({ data: { signedUrl: "https://x/thumb" }, error: null });
    const result = await mintaUploadFoto(db, ID);
    expect(result).toEqual({
      ok: true,
      path: expect.stringMatching(new RegExp(`^${ID}/[0-9a-f-]{36}\.jpg$`)),
      signedUrl: "https://x/utama",
      thumbSignedUrl: "https://x/thumb",
    });
    expect(from).toHaveBeenCalledWith("foto-lansia");
    expect(bucket.createSignedUploadUrl).toHaveBeenNthCalledWith(1, pathOf(result));
    expect(bucket.createSignedUploadUrl).toHaveBeenNthCalledWith(2, pathOf(result).replace(/\.jpg$/, "_t.jpg"));
    expect(callsOf(0, "eq")).toEqual([["id", ID]]);
  });

  it("never reuses a path", async () => {
    const a = await mintaUploadFoto(withStorage([{ data: { setuju_difoto: true } }]).db, ID);
    const b = await mintaUploadFoto(withStorage([{ data: { setuju_difoto: true } }]).db, ID);
    expect(pathOf(a)).not.toBe(pathOf(b));
  });

  it("refuses a bad id without touching the database", async () => {
    const { db, queries, from } = withStorage([]);
    await expect(mintaUploadFoto(db, "../x")).resolves.toEqual({ ok: false, error: "Data lansia tidak ditemukan." });
    expect(queries).toHaveLength(0);
    expect(from).not.toHaveBeenCalled();
  });

  it("refuses an unknown lansia", async () => {
    const { db, from } = withStorage([{ data: null }]);
    await expect(mintaUploadFoto(db, ID)).resolves.toEqual({
      ok: false,
      error: "Data lansia tidak ditemukan.",
    });
    expect(from).not.toHaveBeenCalled();
  });

  // PRD 8.10: photos only with consent to be photographed.
  it("refuses without consent to be photographed", async () => {
    const { db, from } = withStorage([{ data: { setuju_difoto: false } }]);
    await expect(mintaUploadFoto(db, ID)).resolves.toEqual({
      ok: false,
      error: "Foto hanya boleh diunggah bila lansia setuju difoto",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it("throws a generic error when Storage fails for either file", async () => {
    const { db } = withStorage([{ data: { setuju_difoto: true } }], { upload: { data: null, error: { message: "x" } } });
    await expect(mintaUploadFoto(db, ID)).rejects.toThrow("Foto gagal diunggah.");
    const second = withStorage([{ data: { setuju_difoto: true } }]);
    second.bucket.createSignedUploadUrl
      .mockResolvedValueOnce({ data: { signedUrl: "https://x/utama" }, error: null })
      .mockResolvedValueOnce({ data: null as never, error: { message: "x" } as never });
    await expect(mintaUploadFoto(second.db, ID)).rejects.toThrow("Foto gagal diunggah.");
  });

  it("throws a generic error when the lookup fails", async () => {
    const { db } = withStorage([{ error: { code: "57014", message: "timeout" } }]);
    await expect(mintaUploadFoto(db, ID)).rejects.toBeInstanceOf(DataError);
  });
});

const OLD_THUMB = `${ID}/lama-t.jpg`;
const removed = (...rows: Array<[string, string | null]>) => ({
  data: rows.map(([path, thumb_path]) => ({ path, thumb_path })),
});

describe("simpanFoto (a new photo joins the gallery, Revisi 1 §6.1)", () => {
  it("checks the file exists, adds it with tambah_foto_lansia and removes pushed-out files", async () => {
    const { db, bucket, queries, callsOf } = withStorage([
      { data: { setuju_difoto: true } },
      removed([OLD_PATH, OLD_THUMB]),
    ]);
    await expect(simpanFoto(db, ID, NEW_PATH, "2026-12-01", TODAY)).resolves.toEqual({ ok: true });
    expect(bucket.list).toHaveBeenCalledWith(ID, { search: "c0000000-0000-4000-8000-000000000001" });
    expect(callsOf(0, "select")).toEqual([["setuju_difoto"]]);
    expect(queries[1].table).toBe("rpc:tambah_foto_lansia");
    expect(callsOf(1, "args")).toEqual([
      [{ p_lansia_id: ID, p_path: NEW_PATH, p_thumb_path: NEW_THUMB, p_tanggal: "2026-12-01", p_kunjungan_id: null }],
    ]);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH, OLD_THUMB]);
  });

  it("does not call Storage when nothing was pushed out", async () => {
    const { db, bucket } = withStorage([{ data: { setuju_difoto: true } }, removed()]);
    await simpanFoto(db, ID, NEW_PATH, TODAY, TODAY);
    expect(bucket.remove).not.toHaveBeenCalled();
  });

  // [OWASP A01:2021] a client must not point a lansia at another file.
  it.each([
    ["another lansia's folder", `b0000000-0000-4000-8000-000000000002/${FILE}`],
    ["a name the server did not pick", `${ID}/foto-saya.jpg`],
    ["path traversal", `${ID}/../x/${FILE}`],
    ["another extension", `${ID}/c0000000-0000-4000-8000-000000000001.svg`],
    ["a PNG (photos are re-encoded as JPEG)", `${ID}/c0000000-0000-4000-8000-000000000001.png`],
    ["the thumbnail path", `${ID}/${THUMB_FILE}`],
  ])("refuses %s", async (_, path) => {
    const { db, queries } = withStorage([]);
    await expect(simpanFoto(db, ID, path, TODAY, TODAY)).resolves.toEqual({ ok: false, error: "Foto tidak valid." });
    expect(queries).toHaveLength(0);
  });

  it.each([
    ["", "Isi tanggal foto"],
    ["2026-12-03", "Tanggal foto tidak boleh di masa depan"],
    ["kemarin", "Tanggal tidak valid"],
  ])("requires a valid photo date %j", async (tanggal, error) => {
    const { db } = withStorage([]);
    await expect(simpanFoto(db, ID, NEW_PATH, tanggal, TODAY)).resolves.toEqual({ ok: false, error });
  });

  it("refuses a bad id", async () => {
    const { db } = withStorage([]);
    await expect(simpanFoto(db, "x", NEW_PATH, TODAY, TODAY)).resolves.toEqual({
      ok: false,
      error: "Data lansia tidak ditemukan.",
    });
  });

  it("refuses an unknown lansia or missing consent", async () => {
    await expect(simpanFoto(withStorage([{ data: null }]).db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({
      ok: false,
      error: "Data lansia tidak ditemukan.",
    });
    await expect(
      simpanFoto(withStorage([{ data: { setuju_difoto: false } }]).db, ID, NEW_PATH, TODAY, TODAY),
    ).resolves.toEqual({ ok: false, error: "Foto hanya boleh diunggah bila lansia setuju difoto" });
  });

  it("refuses when the file was never uploaded", async () => {
    const { db, queries } = withStorage([{ data: { setuju_difoto: true } }], {
      list: { data: [], error: null },
    });
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({
      ok: false,
      error: "Foto gagal diunggah.",
    });
    expect(queries).toHaveLength(1);
  });

  it("refuses when the thumbnail was never uploaded", async () => {
    const { db } = withStorage([{ data: { setuju_difoto: true } }], { list: { data: [{ name: FILE }], error: null } });
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({ ok: false, error: "Foto gagal diunggah." });
  });

  it("refuses when Storage cannot be listed", async () => {
    const { db } = withStorage([{ data: { setuju_difoto: true } }], {
      list: { data: null, error: { message: "x" } },
    });
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({
      ok: false,
      error: "Foto gagal diunggah.",
    });
  });

  it("throws generic errors when the lookup or the gallery insert fails", async () => {
    await expect(
      simpanFoto(withStorage([{ error: { code: "57014", message: "x" } }]).db, ID, NEW_PATH, TODAY, TODAY),
    ).rejects.toBeInstanceOf(DataError);
    const { db } = withStorage([{ data: { setuju_difoto: true } }, { error: { code: "PC002", message: "x" } }]);
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).rejects.toThrow("Foto tidak dapat disimpan.");
  });
});

describe("hapusFileFoto (Storage clean-up, Revisi 1 §6.3)", () => {
  it("removes photos and thumbnails in one call, skipping missing thumbnails", async () => {
    const { db, bucket } = withStorage([]);
    await hapusFileFoto(db, [
      { path: "a.jpg", thumb_path: "a-t.jpg" },
      { path: "b.jpg", thumb_path: null },
    ]);
    expect(bucket.remove).toHaveBeenCalledTimes(1);
    expect(bucket.remove).toHaveBeenCalledWith(["a.jpg", "a-t.jpg", "b.jpg"]);
  });

  it("retries once, then logs only the file count (no personal data)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { db, bucket } = withStorage([], { remove: [{ error: { message: "x" } }, { error: { message: "y" } }] });
    await hapusFileFoto(db, [{ path: OLD_PATH, thumb_path: null }]);
    expect(bucket.remove).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith("foto-lansia: 1 file gagal dihapus");
    log.mockRestore();
  });

  it("stops after a successful retry", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { db, bucket } = withStorage([], { remove: [{ error: { message: "x" } }] });
    await hapusFileFoto(db, [{ path: OLD_PATH, thumb_path: null }]);
    expect(bucket.remove).toHaveBeenCalledTimes(2);
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("hapusFoto (manual delete from the viewer, Revisi 1 §6.1 no. 8)", () => {
  const FOTO = "f0000000-0000-4000-8000-000000000001";

  it("deletes the row with hapus_foto_lansia and then its files", async () => {
    const { db, bucket, queries, callsOf } = withStorage([removed([OLD_PATH, OLD_THUMB])]);
    await expect(hapusFoto(db, FOTO)).resolves.toEqual({ ok: true });
    expect(queries[0].table).toBe("rpc:hapus_foto_lansia");
    expect(callsOf(0, "args")).toEqual([[{ p_foto_id: FOTO }]]);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH, OLD_THUMB]);
  });

  it("refuses a bad id or a photo that is already gone", async () => {
    const gone = { ok: false, error: "Foto tidak ditemukan." };
    const bad = withStorage([]);
    await expect(hapusFoto(bad.db, "x")).resolves.toEqual(gone);
    expect(bad.queries).toHaveLength(0);
    await expect(hapusFoto(withStorage([removed()]).db, FOTO)).resolves.toEqual(gone);
  });

  it("throws a generic error when the delete fails", async () => {
    await expect(hapusFoto(withStorage([{ error: { code: "x", message: "y" } }]).db, FOTO)).rejects.toThrow(
      "Foto tidak dapat dihapus.",
    );
  });
});

describe("hapusFotoTanpaPersetujuan (PRD 8.10: consent withdrawn -> photos removed)", () => {
  it("deletes the whole gallery, the profile photo and their files when consent is gone", async () => {
    const PROFIL = `${ID}/profil/p.jpg`;
    const { db, bucket, queries, callsOf } = withStorage([
      { data: { setuju_difoto: false } },
      removed([OLD_PATH, OLD_THUMB], [NEW_PATH, null]),
      removed([PROFIL, null]),
    ]);
    await hapusFotoTanpaPersetujuan(db, ID);
    expect(queries[1].table).toBe("foto_lansia");
    expect(callsOf(1, "delete")).toHaveLength(1);
    expect(callsOf(1, "eq")).toEqual([["lansia_id", ID]]);
    expect(callsOf(1, "select")).toEqual([["path, thumb_path"]]);
    // Issue #122: the profile photo is not in the gallery, so it goes on its own.
    expect(queries[2].table).toBe("rpc:hapus_foto_profil");
    expect(callsOf(2, "args")).toEqual([[{ p_lansia_id: ID }]]);
    expect(bucket.remove).toHaveBeenCalledTimes(1);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH, OLD_THUMB, NEW_PATH, PROFIL]);
  });

  it.each([
    ["consent still given", { setuju_difoto: true }],
    ["unknown lansia", null],
  ])("does nothing with %s", async (_, row) => {
    const { db, bucket, queries } = withStorage([{ data: row }]);
    await hapusFotoTanpaPersetujuan(db, ID);
    expect(bucket.remove).not.toHaveBeenCalled();
    expect(queries).toHaveLength(1);
  });

  it("throws generic errors", async () => {
    await expect(
      hapusFotoTanpaPersetujuan(withStorage([{ error: { code: "x", message: "y" } }]).db, ID),
    ).rejects.toBeInstanceOf(DataError);
    await expect(
      hapusFotoTanpaPersetujuan(
        withStorage([{ data: { setuju_difoto: false } }, { error: { code: "x", message: "y" } }]).db,
        ID,
      ),
    ).rejects.toThrow("Foto tidak dapat dihapus.");
    await expect(
      hapusFotoTanpaPersetujuan(
        withStorage([{ data: { setuju_difoto: false } }, removed(), { error: { code: "x", message: "y" } }]).db,
        ID,
      ),
    ).rejects.toThrow("Foto tidak dapat dihapus.");
  });
});
