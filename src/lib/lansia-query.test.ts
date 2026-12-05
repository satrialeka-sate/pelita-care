import { describe, expect, it } from "vitest";
import { lansiaListHref, parseLansiaQuery } from "./lansia-query";

describe("parseLansiaQuery (URL -> list filter)", () => {
  it("returns no filter for an empty URL", () => {
    expect(parseLansiaQuery({})).toEqual({});
  });

  it("reads search, priority and RT", () => {
    expect(parseLansiaQuery({ cari: " siti ", p: "P2", rt: "03" })).toEqual({
      search: "siti",
      prioritas: "P2",
      rt: "03",
    });
  });

  // URL params are user input: only known values become filters.
  it.each([
    ["p", "P5"],
    ["p", "p1"],
    ["p", "P1' or 1=1"],
    ["rt", "09"],
    ["rt", "3"],
    ["rt", "00"],
  ])("ignores an unknown %s value %j", (key, value) => {
    expect(parseLansiaQuery({ [key]: value })).toEqual({});
  });

  it("ignores an empty or blank search", () => {
    expect(parseLansiaQuery({ cari: "   " })).toEqual({});
  });

  it("takes the first value when a key is repeated (?p=P1&p=P2)", () => {
    expect(parseLansiaQuery({ p: ["P1", "P2"], rt: ["02", "05"] })).toEqual({ prioritas: "P1", rt: "02" });
  });

  it("caps a very long search at 100 characters", () => {
    expect(parseLansiaQuery({ cari: "x".repeat(500) }).search).toHaveLength(100);
  });
});

describe("lansiaListHref (filter -> URL)", () => {
  it("is the bare list URL without filters", () => {
    expect(lansiaListHref({})).toBe("/database/lansia");
  });

  it("writes params in a stable order: cari, p, rt", () => {
    expect(lansiaListHref({ rt: "03", prioritas: "P1", search: "siti" })).toBe(
      "/database/lansia?cari=siti&p=P1&rt=03",
    );
  });

  it("applies changes on top of the current filter", () => {
    expect(lansiaListHref({ search: "siti", rt: "03" }, { prioritas: "P2" })).toBe(
      "/database/lansia?cari=siti&p=P2&rt=03",
    );
  });

  it("removes a filter set to undefined (chip 'Semua', 'Semua RT')", () => {
    expect(lansiaListHref({ prioritas: "P2", rt: "03" }, { prioritas: undefined })).toBe(
      "/database/lansia?rt=03",
    );
  });

  it("encodes the search text", () => {
    expect(lansiaListHref({ search: "Siti & Co" })).toBe("/database/lansia?cari=Siti+%26+Co");
  });
});

// Revisi 1 §5.5: chip "Belum lengkap" (?lengkap=belum).
describe("Belum lengkap filter", () => {
  it("reads ?lengkap=belum and ignores other values", () => {
    expect(parseLansiaQuery({ lengkap: "belum" })).toEqual({ belumLengkap: true });
    expect(parseLansiaQuery({ lengkap: "ya" })).toEqual({});
  });

  it("writes it last and drops it when switched off", () => {
    expect(lansiaListHref({ search: "siti", belumLengkap: true })).toBe("/database/lansia?cari=siti&lengkap=belum");
    expect(lansiaListHref({ belumLengkap: true }, { belumLengkap: undefined })).toBe("/database/lansia");
  });
});
