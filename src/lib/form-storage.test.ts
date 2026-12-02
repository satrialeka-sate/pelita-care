import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearDraft, draftKey, loadDraft, saveDraft } from "./form-storage";
import { emptyDraft } from "./lansia-schema";

const TODAY = "2026-12-02";
const fallback = emptyDraft(TODAY);

describe("draftKey", () => {
  it("separates the add form from each edit form", () => {
    expect(draftKey()).toBe("pelita:lansia-form:baru");
    expect(draftKey("b1")).toBe("pelita:lansia-form:b1");
  });
});

// PRD 5.5: closing the page does not lose what was typed (sessionStorage).
describe("form draft storage", () => {
  beforeEach(() => sessionStorage.clear());

  it("saves and loads the step and the draft", () => {
    saveDraft(sessionStorage, "k", 3, { ...fallback, nama_lengkap: "Siti" });
    expect(loadDraft(sessionStorage, "k", fallback)).toEqual({
      step: 3,
      draft: { ...fallback, nama_lengkap: "Siti" },
    });
  });

  it("returns null when nothing is stored", () => {
    expect(loadDraft(sessionStorage, "k", fallback)).toBeNull();
  });

  it("fills fields added after the draft was stored from the fallback", () => {
    sessionStorage.setItem("k", JSON.stringify({ v: 1, step: 2, draft: { nama_lengkap: "Siti" } }));
    const loaded = loadDraft(sessionStorage, "k", fallback);
    expect(loaded?.draft.nama_lengkap).toBe("Siti");
    expect(loaded?.draft.alat_bantu).toEqual([]);
  });

  it.each([
    ["broken JSON", "{nope"],
    ["another version", JSON.stringify({ v: 2, step: 1, draft: {} })],
    ["a step out of range", JSON.stringify({ v: 1, step: 9, draft: {} })],
    ["a draft that is not an object", JSON.stringify({ v: 1, step: 1, draft: "x" })],
    ["null", "null"],
  ])("ignores %s", (_, raw) => {
    sessionStorage.setItem("k", raw);
    expect(loadDraft(sessionStorage, "k", fallback)).toBeNull();
  });

  it("clears the stored draft", () => {
    saveDraft(sessionStorage, "k", 1, fallback);
    clearDraft(sessionStorage, "k");
    expect(sessionStorage.getItem("k")).toBeNull();
  });

  // Private mode / blocked storage throws; the form must keep working.
  it("never throws when storage is unavailable", () => {
    const broken = {
      getItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      setItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      removeItem: vi.fn(() => {
        throw new Error("blocked");
      }),
    } as unknown as Storage;
    expect(loadDraft(broken, "k", fallback)).toBeNull();
    expect(() => saveDraft(broken, "k", 1, fallback)).not.toThrow();
    expect(() => clearDraft(broken, "k")).not.toThrow();
  });
});
