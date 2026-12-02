import { describe, expect, it, vi } from "vitest";
import { fakeSupabase, type QueryResult } from "@/test/fake-supabase";
import { DataError } from "./errors";
import { hapusFotoTanpaPersetujuan, mintaUploadFoto, simpanFoto } from "./foto";

const ID = "b0000000-0000-4000-8000-000000000001";
const FILE = "c0000000-0000-4000-8000-000000000001.jpg";
const NEW_PATH = `${ID}/${FILE}`;
const OLD_PATH = `${ID}/lama.jpg`;
const TODAY = "2026-12-02";

type StorageResults = {
  upload?: { data: { signedUrl: string } | null; error: { message: string } | null };
  list?: { data: Array<{ name: string }> | null; error: { message: string } | null };
  remove?: { error: { message: string } | null };
};

/** fakeSupabase for table queries plus a recording Storage double. */
function withStorage(results: QueryResult[], storage: StorageResults = {}) {
  const fake = fakeSupabase(...results);
  const bucket = {
    createSignedUploadUrl: vi.fn(
      async () => storage.upload ?? { data: { signedUrl: "https://x/upload?token=t" }, error: null },
    ),
    list: vi.fn(async () => storage.list ?? { data: [{ name: FILE }], error: null }),
    remove: vi.fn(async () => storage.remove ?? { error: null }),
  };
  const from = vi.fn(() => bucket);
  (fake.db as unknown as { storage: unknown }).storage = { from };
  return { ...fake, from, bucket };
}

const pathOf = (result: unknown) => (result as { path: string }).path;

describe("mintaUploadFoto (server picks the path, consent required)", () => {
  it("returns a signed upload URL for a random path in the lansia's folder", async () => {
    const { db, from, bucket, callsOf } = withStorage([{ data: { setuju_difoto: true } }]);
    const result = await mintaUploadFoto(db, ID, "image/png");
    expect(result).toEqual({
      ok: true,
      path: expect.stringMatching(new RegExp(`^${ID}/[0-9a-f-]{36}\\.png$`)),
      signedUrl: "https://x/upload?token=t",
    });
    expect(from).toHaveBeenCalledWith("foto-lansia");
    expect(bucket.createSignedUploadUrl).toHaveBeenCalledWith(pathOf(result));
    expect(callsOf(0, "eq")).toEqual([["id", ID]]);
  });

  it("never reuses a path", async () => {
    const a = await mintaUploadFoto(withStorage([{ data: { setuju_difoto: true } }]).db, ID, "image/jpeg");
    const b = await mintaUploadFoto(withStorage([{ data: { setuju_difoto: true } }]).db, ID, "image/jpeg");
    expect(pathOf(a)).not.toBe(pathOf(b));
  });

  it.each([
    ["a bad id", "../x", "image/jpeg", "Data lansia tidak ditemukan."],
    ["a type outside the list", ID, "image/svg+xml", "Foto harus berformat JPG, PNG, atau WebP"],
  ])("refuses %s without touching the database", async (_, id, type, error) => {
    const { db, queries, from } = withStorage([]);
    await expect(mintaUploadFoto(db, id, type)).resolves.toEqual({ ok: false, error });
    expect(queries).toHaveLength(0);
    expect(from).not.toHaveBeenCalled();
  });

  it("refuses an unknown lansia", async () => {
    const { db, from } = withStorage([{ data: null }]);
    await expect(mintaUploadFoto(db, ID, "image/jpeg")).resolves.toEqual({
      ok: false,
      error: "Data lansia tidak ditemukan.",
    });
    expect(from).not.toHaveBeenCalled();
  });

  // PRD 8.10: photos only with consent to be photographed.
  it("refuses without consent to be photographed", async () => {
    const { db, from } = withStorage([{ data: { setuju_difoto: false } }]);
    await expect(mintaUploadFoto(db, ID, "image/jpeg")).resolves.toEqual({
      ok: false,
      error: "Foto hanya boleh diunggah bila lansia setuju difoto",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it("throws a generic error when Storage fails", async () => {
    const { db } = withStorage([{ data: { setuju_difoto: true } }], { upload: { data: null, error: { message: "x" } } });
    await expect(mintaUploadFoto(db, ID, "image/jpeg")).rejects.toThrow("Foto gagal diunggah.");
  });

  it("throws a generic error when the lookup fails", async () => {
    const { db } = withStorage([{ error: { code: "57014", message: "timeout" } }]);
    await expect(mintaUploadFoto(db, ID, "image/jpeg")).rejects.toBeInstanceOf(DataError);
  });
});

describe("simpanFoto (record an uploaded photo)", () => {
  it("checks the file exists, records path + date, and removes the previous photo", async () => {
    const { db, bucket, callsOf } = withStorage([
      { data: { setuju_difoto: true, foto_path: OLD_PATH } },
      { data: null },
    ]);
    await expect(simpanFoto(db, ID, NEW_PATH, "2026-12-01", TODAY)).resolves.toEqual({ ok: true });
    expect(bucket.list).toHaveBeenCalledWith(ID, { search: FILE });
    expect(callsOf(1, "update")).toEqual([[{ foto_path: NEW_PATH, tanggal_foto: "2026-12-01" }]]);
    expect(callsOf(1, "eq")).toEqual([["id", ID]]);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH]);
  });

  it("does not remove anything when there was no photo", async () => {
    const { db, bucket } = withStorage([{ data: { setuju_difoto: true, foto_path: null } }, { data: null }]);
    await simpanFoto(db, ID, NEW_PATH, TODAY, TODAY);
    expect(bucket.remove).not.toHaveBeenCalled();
  });

  it("still succeeds if the old file cannot be removed", async () => {
    const { db } = withStorage([{ data: { setuju_difoto: true, foto_path: OLD_PATH } }, { data: null }], {
      remove: { error: { message: "x" } },
    });
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({ ok: true });
  });

  // [OWASP A01:2021] a client must not point a lansia at another file.
  it.each([
    ["another lansia's folder", `b0000000-0000-4000-8000-000000000002/${FILE}`],
    ["a name the server did not pick", `${ID}/foto-saya.jpg`],
    ["path traversal", `${ID}/../x/${FILE}`],
    ["another extension", `${ID}/c0000000-0000-4000-8000-000000000001.svg`],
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
      simpanFoto(withStorage([{ data: { setuju_difoto: false, foto_path: null } }]).db, ID, NEW_PATH, TODAY, TODAY),
    ).resolves.toEqual({ ok: false, error: "Foto hanya boleh diunggah bila lansia setuju difoto" });
  });

  it("refuses when the file was never uploaded", async () => {
    const { db, queries } = withStorage([{ data: { setuju_difoto: true, foto_path: null } }], {
      list: { data: [], error: null },
    });
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({
      ok: false,
      error: "Foto gagal diunggah.",
    });
    expect(queries).toHaveLength(1);
  });

  it("refuses when Storage cannot be listed", async () => {
    const { db } = withStorage([{ data: { setuju_difoto: true, foto_path: null } }], {
      list: { data: null, error: { message: "x" } },
    });
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({
      ok: false,
      error: "Foto gagal diunggah.",
    });
  });

  it("throws generic errors when the lookup or the update fails", async () => {
    await expect(
      simpanFoto(withStorage([{ error: { code: "57014", message: "x" } }]).db, ID, NEW_PATH, TODAY, TODAY),
    ).rejects.toBeInstanceOf(DataError);
    const { db } = withStorage([
      { data: { setuju_difoto: true, foto_path: null } },
      { error: { code: "23514", message: "x" } },
    ]);
    await expect(simpanFoto(db, ID, NEW_PATH, TODAY, TODAY)).rejects.toThrow("Foto tidak dapat disimpan.");
  });
});

describe("hapusFotoTanpaPersetujuan (PRD 8.10: consent withdrawn -> photo removed)", () => {
  it("removes the file and clears the columns when consent is gone", async () => {
    const { db, bucket, callsOf } = withStorage([
      { data: { setuju_difoto: false, foto_path: OLD_PATH } },
      { data: null },
    ]);
    await hapusFotoTanpaPersetujuan(db, ID);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH]);
    expect(callsOf(1, "update")).toEqual([[{ foto_path: null, tanggal_foto: null }]]);
    expect(callsOf(1, "eq")).toEqual([["id", ID]]);
  });

  it.each([
    ["consent still given", { setuju_difoto: true, foto_path: OLD_PATH }],
    ["no photo", { setuju_difoto: false, foto_path: null }],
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
        withStorage([{ data: { setuju_difoto: false, foto_path: OLD_PATH } }, { error: { code: "x", message: "y" } }])
          .db,
        ID,
      ),
    ).rejects.toBeInstanceOf(DataError);
  });
});
