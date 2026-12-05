import { describe, expect, it, vi } from "vitest";
import { fakeSupabase, type QueryResult } from "@/test/fake-supabase";
import { DataError } from "./errors";
import { getFotoUtama, getGaleri } from "./foto";

const LANSIA = "b0000000-0000-4000-8000-000000000001";
const FOTO = "f0000000-0000-4000-8000-000000000001";

function withStorage(results: QueryResult[], signed: Record<string, string> = {}) {
  const fake = fakeSupabase(...results);
  const bucket = {
    createSignedUrls: vi.fn(async (paths: string[]) => ({
      data: paths.map((path) => ({ path, signedUrl: signed[path] ?? "", error: signed[path] ? null : "missing" })),
      error: null,
    })),
    createSignedUrl: vi.fn(async (path: string) => ({ data: { signedUrl: `https://x/${path}` }, error: null })),
  };
  (fake.db as unknown as { storage: unknown }).storage = { from: () => bucket };
  return { ...fake, bucket };
}

const row = (n: number, over: object = {}) => ({
  id: `f0000000-0000-4000-8000-00000000000${n}`,
  path: `${LANSIA}/${n}.jpg`,
  thumb_path: `${LANSIA}/${n}_t.jpg`,
  tanggal_foto: `2026-11-0${n}`,
  kunjungan: null,
  ...over,
});

describe("getGaleri (Revisi 1 §6.4: newest 9, thumbnails and the hero photo in one call)", () => {
  it("reads the newest nine photos of the lansia, newest first", async () => {
    const { db, queries, callsOf } = withStorage([{ data: [] }]);
    await expect(getGaleri(db, LANSIA)).resolves.toEqual({ fotos: [], heroUrl: null });
    expect(queries[0].table).toBe("foto_lansia");
    expect(callsOf(0, "select")).toEqual([["id, path, thumb_path, tanggal_foto, kunjungan:kunjungan_id(tanggal)"]]);
    expect(callsOf(0, "eq")).toEqual([["lansia_id", LANSIA]]);
    expect(callsOf(0, "order")).toEqual([
      ["created_at", { ascending: false }],
      ["id", { ascending: false }],
    ]);
    expect(callsOf(0, "limit")).toEqual([[9]]);
  });

  it("signs every thumbnail and the newest main photo together, never sending paths", async () => {
    const { db, bucket } = withStorage(
      [{ data: [row(2, { kunjungan: { tanggal: "2026-11-12" } }), row(1, { thumb_path: null })] }],
      {
        [`${LANSIA}/2_t.jpg`]: "https://x/2t",
        [`${LANSIA}/2.jpg`]: "https://x/2",
        [`${LANSIA}/1.jpg`]: "https://x/1",
      },
    );
    await expect(getGaleri(db, LANSIA)).resolves.toEqual({
      heroUrl: "https://x/2",
      fotos: [
        { id: row(2).id, thumbUrl: "https://x/2t", tanggal: "2026-11-02", kunjunganTanggal: "2026-11-12" },
        // Photos from before thumbnails show their main photo.
        { id: row(1).id, thumbUrl: "https://x/1", tanggal: "2026-11-01", kunjunganTanggal: null },
      ],
    });
    expect(bucket.createSignedUrls).toHaveBeenCalledExactlyOnceWith(
      [`${LANSIA}/2_t.jpg`, `${LANSIA}/1.jpg`, `${LANSIA}/2.jpg`],
      600,
    );
  });

  it("keeps a photo whose file cannot be signed, without a URL", async () => {
    const { db } = withStorage([{ data: [row(1)] }]);
    await expect(getGaleri(db, LANSIA)).resolves.toEqual({
      heroUrl: null,
      fotos: [{ id: row(1).id, thumbUrl: null, tanggal: "2026-11-01", kunjunganTanggal: null }],
    });
  });

  it("returns an empty gallery for a bad id and throws a generic error on failure", async () => {
    const bad = withStorage([]);
    await expect(getGaleri(bad.db, "x")).resolves.toEqual({ fotos: [], heroUrl: null });
    expect(bad.queries).toHaveLength(0);
    await expect(getGaleri(withStorage([{ data: null }]).db, LANSIA)).resolves.toEqual({ fotos: [], heroUrl: null });
    await expect(getGaleri(withStorage([{ error: { message: "x" } }]).db, LANSIA)).rejects.toBeInstanceOf(DataError);
  });
});

describe("getFotoUtama (main photo signed when the viewer needs it)", () => {
  it("signs the main photo of one gallery row", async () => {
    const { db, callsOf } = withStorage([{ data: { path: `${LANSIA}/1.jpg` } }]);
    await expect(getFotoUtama(db, FOTO)).resolves.toBe(`https://x/${LANSIA}/1.jpg`);
    expect(callsOf(0, "select")).toEqual([["path"]]);
    expect(callsOf(0, "eq")).toEqual([["id", FOTO]]);
  });

  it("returns null for a bad id or a photo that is gone, and throws on failure", async () => {
    const bad = withStorage([]);
    await expect(getFotoUtama(bad.db, "x")).resolves.toBeNull();
    expect(bad.queries).toHaveLength(0);
    await expect(getFotoUtama(withStorage([{ data: null }]).db, FOTO)).resolves.toBeNull();
    await expect(getFotoUtama(withStorage([{ error: { message: "x" } }]).db, FOTO)).rejects.toThrow(
      "Foto tidak dapat dimuat.",
    );
  });
});
