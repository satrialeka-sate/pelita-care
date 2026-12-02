import { describe, expect, it } from "vitest";
import { formatJam, formatTanggal, hitungUsia, initials, todayJakarta, usiaLabel } from "./format";

describe("formatTanggal (rule 8.12: '18 Nov 2026', Asia/Jakarta)", () => {
  it.each([
    ["2026-11-18", "18 Nov 2026"],
    ["2026-08-05", "5 Agu 2026"],
    ["2026-05-01", "1 Mei 2026"],
    ["1948-03-14", "14 Mar 1948"],
  ])("formats the date %s as %s", (input, expected) => {
    expect(formatTanggal(input)).toBe(expected);
  });

  // corner case: a timestamp late on the 17th in UTC is already the 18th in
  // Jakarta (UTC+7); showing the UTC day would be off by one.
  it("uses the Jakarta calendar day for timestamps", () => {
    expect(formatTanggal("2026-11-17T18:30:00Z")).toBe("18 Nov 2026");
    expect(formatTanggal("2026-11-17T16:59:59Z")).toBe("17 Nov 2026");
  });

  it.each([null, undefined, ""])("shows a dash for empty values (%j)", (value) => {
    expect(formatTanggal(value)).toBe("—");
  });

  it("shows a dash instead of 'Invalid Date' for garbage", () => {
    expect(formatTanggal("bukan-tanggal")).toBe("—");
  });
});

describe("formatJam (rule 8.12: '09.00')", () => {
  it.each([
    ["09:00:00", "09.00"],
    ["13:05", "13.05"],
    ["00:00:00", "00.00"],
  ])("formats %s as %s", (input, expected) => {
    expect(formatJam(input)).toBe(expected);
  });

  it("shows a dash for empty or malformed values", () => {
    expect(formatJam(null)).toBe("—");
    expect(formatJam("9")).toBe("—");
  });
});

describe("usiaLabel", () => {
  it("adds the short unit used on cards", () => {
    expect(usiaLabel(78)).toBe("78 th");
  });

  it("shows a dash when usia is unknown", () => {
    expect(usiaLabel(null)).toBe("—");
  });
});

describe("initials (avatar)", () => {
  it.each([
    ["Siti Aminah", "SA"],
    ["Sugiono", "SU"], // single name: first two letters (Figma 1.3)
    ["kartini rahayu dewi", "KR"], // first two words, upper-cased
    ["  Maryam   Nur ", "MN"],
    ["A", "A"],
    ["", "?"],
  ])("%j -> %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});

describe("todayJakarta (date inputs and 'not in the future' checks use Jakarta time)", () => {
  it("returns the Jakarta date as YYYY-MM-DD", () => {
    expect(todayJakarta(new Date("2026-12-02T10:00:00Z"))).toBe("2026-12-02");
  });

  it("is already the next day in Jakarta at 17:00 UTC (corner case)", () => {
    expect(todayJakarta(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  });

  it("defaults to now", () => {
    expect(todayJakarta()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("hitungUsia (rule 8.2: full years between birth date and today)", () => {
  it.each([
    ["1948-03-14", "2026-12-02", 78],
    ["1948-12-02", "2026-12-02", 78], // birthday today (boundary)
    ["1948-12-03", "2026-12-02", 77], // birthday tomorrow (boundary)
    ["2026-12-02", "2026-12-02", 0],
    ["1948-02-29", "2026-02-28", 77], // leap-day birthday, not yet reached
  ])("%s on %s -> %i", (lahir, today, usia) => {
    expect(hitungUsia(lahir, today)).toBe(usia);
  });

  it.each([[""], ["14/03/1948"], ["2026-12-03"]])("returns null for %j (empty, malformed or in the future)", (lahir) => {
    expect(hitungUsia(lahir, "2026-12-02")).toBeNull();
  });
});
