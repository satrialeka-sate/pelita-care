import { describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/supabase/server";
import { FOTO_URL_SECONDS, getFotoUrl, withFotoUrl } from "./foto";

function fakeStorage(result: { data: { signedUrl: string } | null; error: { message: string } | null }) {
  const createSignedUrl = vi.fn(async () => result);
  const from = vi.fn(() => ({ createSignedUrl }));
  return { db: { storage: { from } } as unknown as Db, from, createSignedUrl };
}

describe("getFotoUrl (PRD 9: private bucket, 10-minute signed URL)", () => {
  it("signs the path in the private foto-lansia bucket for 10 minutes", async () => {
    const { db, from, createSignedUrl } = fakeStorage({ data: { signedUrl: "https://x/signed" }, error: null });
    await expect(getFotoUrl(db, "b0000000-0000-4000-8000-000000000001/2026-11-03.jpg")).resolves.toBe(
      "https://x/signed",
    );
    expect(FOTO_URL_SECONDS).toBe(600);
    expect(from).toHaveBeenCalledWith("foto-lansia");
    expect(createSignedUrl).toHaveBeenCalledWith("b0000000-0000-4000-8000-000000000001/2026-11-03.jpg", 600);
  });

  it("returns null without calling storage when there is no photo", async () => {
    const { db, from } = fakeStorage({ data: null, error: null });
    await expect(getFotoUrl(db, null)).resolves.toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  // A missing photo must not break the whole detail page.
  it("returns null when signing fails (e.g. file deleted)", async () => {
    const { db } = fakeStorage({ data: null, error: { message: "Object not found" } });
    await expect(getFotoUrl(db, "b0/x.jpg")).resolves.toBeNull();
  });

  // [OWASP A01:2021] defence in depth: never sign a path outside the
  // lansia folder layout, even if a bad value reached the database.
  it.each(["../other-bucket/x.jpg", "a/../../x.jpg", "/etc/passwd", "a\\..\\x.jpg", ""])(
    "refuses a suspicious path %j without calling storage",
    async (path) => {
      const { db, from } = fakeStorage({ data: { signedUrl: "https://x/signed" }, error: null });
      await expect(getFotoUrl(db, path)).resolves.toBeNull();
      expect(from).not.toHaveBeenCalled();
    },
  );
});

describe("withFotoUrl (Revisi 1 §3.3: thumbnails signed in one call, paths stay on the server)", () => {
  const A = "b0000000-0000-4000-8000-000000000001";
  const B = "b0000000-0000-4000-8000-000000000002";
  const row = (id: string, foto: Partial<{ foto_path: string | null; foto_thumb_path: string | null; setuju_difoto: boolean }>) => ({
    id,
    foto_path: null,
    foto_thumb_path: null,
    setuju_difoto: true,
    ...foto,
  });

  function fakeBatch(result: { data: Array<{ path: string | null; signedUrl: string; error: string | null }> | null; error: { message: string } | null }) {
    const createSignedUrls = vi.fn(async () => result);
    const from = vi.fn(() => ({ createSignedUrls }));
    return { db: { storage: { from } } as unknown as Db, from, createSignedUrls };
  }

  it("signs every thumbnail at once and drops the paths", async () => {
    const { db, from, createSignedUrls } = fakeBatch({
      data: [
        { path: `${A}/a_t.jpg`, signedUrl: "https://x/a", error: null },
        { path: `${B}/b_t.jpg`, signedUrl: "https://x/b", error: null },
      ],
      error: null,
    });
    const result = await withFotoUrl(db, [
      row(A, { foto_path: `${A}/a.jpg`, foto_thumb_path: `${A}/a_t.jpg` }),
      row(B, { foto_path: `${B}/b.jpg`, foto_thumb_path: `${B}/b_t.jpg` }),
    ]);
    expect(from).toHaveBeenCalledWith("foto-lansia");
    expect(createSignedUrls).toHaveBeenCalledExactlyOnceWith([`${A}/a_t.jpg`, `${B}/b_t.jpg`], 600);
    expect(result).toEqual([
      { id: A, setuju_difoto: true, foto_url: "https://x/a" },
      { id: B, setuju_difoto: true, foto_url: "https://x/b" },
    ]);
  });

  it("falls back to the main photo for photos from before thumbnails", async () => {
    const { db, createSignedUrls } = fakeBatch({ data: [{ path: `${A}/lama.png`, signedUrl: "https://x/lama", error: null }], error: null });
    await expect(withFotoUrl(db, [row(A, { foto_path: `${A}/lama.png` })])).resolves.toEqual([
      { id: A, setuju_difoto: true, foto_url: "https://x/lama" },
    ]);
    expect(createSignedUrls).toHaveBeenCalledWith([`${A}/lama.png`], 600);
  });

  // PRD 8.10: no photo without consent to be photographed.
  it("shows no photo without consent, and skips Storage when there is nothing to sign", async () => {
    const { db, createSignedUrls } = fakeBatch({ data: [], error: null });
    await expect(
      withFotoUrl(db, [row(A, { foto_path: `${A}/a.jpg`, setuju_difoto: false }), row(B, {})]),
    ).resolves.toEqual([
      { id: A, setuju_difoto: false, foto_url: null },
      { id: B, setuju_difoto: true, foto_url: null },
    ]);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });

  it("never signs a suspicious path [OWASP A01:2021]", async () => {
    const { db, createSignedUrls } = fakeBatch({ data: [], error: null });
    await expect(withFotoUrl(db, [row(A, { foto_thumb_path: "../rahasia.jpg" })])).resolves.toEqual([
      { id: A, setuju_difoto: true, foto_url: null },
    ]);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });

  it("shows initials instead when Storage fails, for one file or for all", async () => {
    const one = fakeBatch({
      data: [
        { path: `${A}/a_t.jpg`, signedUrl: "", error: "Object not found" },
        { path: null, signedUrl: "", error: "x" },
      ],
      error: null,
    });
    await expect(withFotoUrl(one.db, [row(A, { foto_thumb_path: `${A}/a_t.jpg` })])).resolves.toEqual([
      { id: A, setuju_difoto: true, foto_url: null },
    ]);
    const all = fakeBatch({ data: null, error: { message: "down" } });
    await expect(withFotoUrl(all.db, [row(A, { foto_thumb_path: `${A}/a_t.jpg` })])).resolves.toEqual([
      { id: A, setuju_difoto: true, foto_url: null },
    ]);
  });
});
