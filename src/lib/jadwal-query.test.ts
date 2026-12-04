import { describe, expect, it } from "vitest";
import {
  geserHari,
  hariPendek,
  jadwalHref,
  judulBulan,
  mingguDari,
  parseJadwalQuery,
  tanggalLengkap,
  tanggalPendek,
} from "./jadwal-query";

const TODAY = "2026-11-18"; // a Wednesday

describe("parseJadwalQuery (/kunjungan/jadwal)", () => {
  it("defaults to today's tab on today", () => {
    expect(parseJadwalQuery({}, TODAY)).toEqual({ tanggal: TODAY, tab: "hari" });
  });

  it("reads a real date and a known tab", () => {
    expect(parseJadwalQuery({ tanggal: "2026-12-01", tab: "terlambat" }, TODAY)).toEqual({
      tanggal: "2026-12-01",
      tab: "terlambat",
    });
  });

  it("falls back for fake dates, unknown tabs and repeated params", () => {
    expect(parseJadwalQuery({ tanggal: "2026-02-30", tab: "semua" }, TODAY)).toEqual({ tanggal: TODAY, tab: "hari" });
    expect(parseJadwalQuery({ tanggal: ["2026-12-01", "x"], tab: ["selesai"] }, TODAY)).toEqual({
      tanggal: TODAY,
      tab: "hari",
    });
  });
});

describe("jadwalHref", () => {
  it("keeps the date and leaves out the default tab", () => {
    expect(jadwalHref({ tanggal: TODAY, tab: "hari" })).toBe(`/kunjungan/jadwal?tanggal=${TODAY}`);
    expect(jadwalHref({ tanggal: TODAY, tab: "akan_datang" })).toBe(
      `/kunjungan/jadwal?tanggal=${TODAY}&tab=akan_datang`,
    );
  });
});

describe("week helpers (PRD 6.3: Sen-Min strip)", () => {
  it("lists Monday to Sunday of the week holding a date", () => {
    expect(mingguDari(TODAY)).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
    expect(mingguDari("2026-11-22")[0]).toBe("2026-11-16"); // Sunday belongs to the week before
    expect(mingguDari("2026-11-16")[0]).toBe("2026-11-16");
  });

  it("moves days across months and years", () => {
    expect(geserHari(TODAY, 7)).toBe("2026-11-25");
    expect(geserHari(TODAY, -7)).toBe("2026-11-11");
    expect(geserHari("2026-12-29", 7)).toBe("2027-01-05");
  });

  it("formats day names, month titles and short dates in Indonesian", () => {
    expect(hariPendek(TODAY)).toEqual({ hari: "Rab", tanggal: "18" });
    expect(hariPendek("2026-11-22")).toEqual({ hari: "Min", tanggal: "22" });
    expect(judulBulan(TODAY)).toBe("November 2026");
    expect(tanggalPendek(TODAY)).toBe("Rab, 18 Nov");
    expect(tanggalLengkap(TODAY)).toBe("Rabu, 18 Nov 2026");
  });
});
