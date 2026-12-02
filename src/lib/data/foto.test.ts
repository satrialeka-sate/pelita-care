import { describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/supabase/server";
import { FOTO_URL_SECONDS, getFotoUrl } from "./foto";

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
