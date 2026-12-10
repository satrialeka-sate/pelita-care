import { describe, expect, it, vi } from "vitest";
import { fakeSupabase, type QueryResult } from "@/test/fake-supabase";
import { DataError } from "./errors";
import { hapusFotoProfil, mintaUploadFotoProfil, simpanFotoProfil } from "./foto";

// Issue #122 (client 8 Dec 2026): the profile photo is separate from the
// gallery. It lives in <lansia-id>/profil/ and on the lansia row.
const ID = "b0000000-0000-4000-8000-000000000001";
const NAME = "c0000000-0000-4000-8000-000000000001";
const FOLDER = `${ID}/profil`;
const NEW_PATH = `${FOLDER}/${NAME}.jpg`;
const NEW_THUMB = `${FOLDER}/${NAME}_t.jpg`;
const OLD_PATH = `${FOLDER}/lama.jpg`;
const OLD_THUMB = `${FOLDER}/lama_t.jpg`;
const TODAY = "2026-12-08";

function withStorage(results: QueryResult[], list = { data: [{ name: `${NAME}.jpg` }, { name: `${NAME}_t.jpg` }], error: null as { message: string } | null }) {
  const fake = fakeSupabase(...results);
  const bucket = {
    createSignedUploadUrl: vi.fn(async (path: string) => ({ data: { signedUrl: `https://x/${path}` }, error: null })),
    list: vi.fn(async () => list),
    remove: vi.fn(async () => ({ error: null })),
  };
  const from = vi.fn(() => bucket);
  (fake.db as unknown as { storage: unknown }).storage = { from };
  return { ...fake, from, bucket };
}

const consent = (setuju_difoto: boolean | null) => ({ data: setuju_difoto === null ? null : { setuju_difoto } });
const files = (...rows: Array<[string, string | null]>) => ({
  data: rows.map(([path, thumb_path]) => ({ path, thumb_path })),
});
const NOT_FOUND = { ok: false, error: "Data lansia tidak ditemukan." };
const NO_CONSENT = { ok: false, error: "Foto hanya boleh diunggah bila lansia setuju difoto" };

describe("mintaUploadFotoProfil (profile photo upload URL, issue #122)", () => {
  it("issues a JPEG and its thumbnail in the lansia's profil folder", async () => {
    const { db, bucket } = withStorage([consent(true)]);
    const result = await mintaUploadFotoProfil(db, ID);
    expect(result).toMatchObject({ ok: true, path: expect.stringMatching(new RegExp(`^${FOLDER}/[0-9a-f-]{36}\\.jpg$`)) });
    const path = (result as { path: string }).path;
    expect(bucket.createSignedUploadUrl).toHaveBeenNthCalledWith(1, path);
    expect(bucket.createSignedUploadUrl).toHaveBeenNthCalledWith(2, path.replace(/\.jpg$/, "_t.jpg"));
  });

  it("refuses a bad id, an unknown lansia and missing consent (PRD 8.10)", async () => {
    const bad = withStorage([]);
    await expect(mintaUploadFotoProfil(bad.db, "../x")).resolves.toEqual(NOT_FOUND);
    expect(bad.queries).toHaveLength(0);
    await expect(mintaUploadFotoProfil(withStorage([consent(null)]).db, ID)).resolves.toEqual(NOT_FOUND);
    const tanpa = withStorage([consent(false)]);
    await expect(mintaUploadFotoProfil(tanpa.db, ID)).resolves.toEqual(NO_CONSENT);
    expect(tanpa.from).not.toHaveBeenCalled();
  });
});

describe("simpanFotoProfil (replaces the profile photo, never touches the gallery)", () => {
  it("checks the files, stores them with ganti_foto_profil and deletes the old ones", async () => {
    const { db, bucket, queries, callsOf } = withStorage([consent(true), files([OLD_PATH, OLD_THUMB])]);
    await expect(simpanFotoProfil(db, ID, NEW_PATH, "2026-12-07", TODAY)).resolves.toEqual({ ok: true });
    expect(bucket.list).toHaveBeenCalledWith(FOLDER, { search: NAME });
    expect(queries[1].table).toBe("rpc:ganti_foto_profil");
    expect(callsOf(1, "args")).toEqual([
      [{ p_lansia_id: ID, p_path: NEW_PATH, p_thumb_path: NEW_THUMB, p_tanggal: "2026-12-07" }],
    ]);
    expect(queries.some((q) => q.table === "foto_lansia" || q.table === "rpc:tambah_foto_lansia")).toBe(false);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH, OLD_THUMB]);
  });

  it("does not call Storage remove for a first photo or the same path sent twice", async () => {
    const first = withStorage([consent(true), files()]);
    await simpanFotoProfil(first.db, ID, NEW_PATH, TODAY, TODAY);
    expect(first.bucket.remove).not.toHaveBeenCalled();
    const again = withStorage([consent(true), files([NEW_PATH, NEW_THUMB])]);
    await simpanFotoProfil(again.db, ID, NEW_PATH, TODAY, TODAY);
    expect(again.bucket.remove).not.toHaveBeenCalled();
  });

  // [OWASP A01:2021] only a path mintaUploadFotoProfil could have issued.
  it.each([
    ["a gallery path", `${ID}/${NAME}.jpg`],
    ["another lansia's folder", `b0000000-0000-4000-8000-000000000002/profil/${NAME}.jpg`],
    ["a name the server did not pick", `${FOLDER}/saya.jpg`],
    ["path traversal", `${ID}/profil/../${NAME}.jpg`],
    ["the thumbnail", NEW_THUMB],
    ["another extension", `${FOLDER}/${NAME}.png`],
  ])("refuses %s", async (_, path) => {
    const { db, queries } = withStorage([]);
    await expect(simpanFotoProfil(db, ID, path, TODAY, TODAY)).resolves.toEqual({ ok: false, error: "Foto tidak valid." });
    expect(queries).toHaveLength(0);
  });

  it("refuses a bad id, a bad date, an unknown lansia and missing consent", async () => {
    await expect(simpanFotoProfil(withStorage([]).db, "x", NEW_PATH, TODAY, TODAY)).resolves.toEqual(NOT_FOUND);
    await expect(simpanFotoProfil(withStorage([]).db, ID, NEW_PATH, "2026-12-09", TODAY)).resolves.toEqual({
      ok: false,
      error: "Tanggal foto tidak boleh di masa depan",
    });
    await expect(simpanFotoProfil(withStorage([consent(null)]).db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual(NOT_FOUND);
    await expect(simpanFotoProfil(withStorage([consent(false)]).db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual(NO_CONSENT);
  });

  it("refuses when the files were never uploaded", async () => {
    const { db, queries } = withStorage([consent(true)], { data: [{ name: `${NAME}.jpg` }], error: null });
    await expect(simpanFotoProfil(db, ID, NEW_PATH, TODAY, TODAY)).resolves.toEqual({ ok: false, error: "Foto gagal diunggah." });
    expect(queries).toHaveLength(1);
  });

  it("throws generic errors", async () => {
    await expect(
      simpanFotoProfil(withStorage([{ error: { code: "57014", message: "x" } }]).db, ID, NEW_PATH, TODAY, TODAY),
    ).rejects.toBeInstanceOf(DataError);
    await expect(
      simpanFotoProfil(withStorage([consent(true), { error: { code: "PC002", message: "x" } }]).db, ID, NEW_PATH, TODAY, TODAY),
    ).rejects.toThrow("Foto profil tidak dapat disimpan.");
  });
});

describe("hapusFotoProfil (remove the profile photo from the Detail page)", () => {
  it("clears it with hapus_foto_profil and deletes its files", async () => {
    const { db, bucket, queries, callsOf } = withStorage([files([OLD_PATH, OLD_THUMB])]);
    await expect(hapusFotoProfil(db, ID)).resolves.toEqual({ ok: true });
    expect(queries[0].table).toBe("rpc:hapus_foto_profil");
    expect(callsOf(0, "args")).toEqual([[{ p_lansia_id: ID }]]);
    expect(bucket.remove).toHaveBeenCalledWith([OLD_PATH, OLD_THUMB]);
  });

  it("refuses a bad id or a lansia without a profile photo", async () => {
    const gone = { ok: false, error: "Foto profil tidak ditemukan." };
    const bad = withStorage([]);
    await expect(hapusFotoProfil(bad.db, "x")).resolves.toEqual(gone);
    expect(bad.queries).toHaveLength(0);
    await expect(hapusFotoProfil(withStorage([files()]).db, ID)).resolves.toEqual(gone);
  });

  it("throws a generic error when the update fails", async () => {
    await expect(hapusFotoProfil(withStorage([{ error: { code: "x", message: "y" } }]).db, ID)).rejects.toThrow(
      "Foto tidak dapat dihapus.",
    );
  });
});
