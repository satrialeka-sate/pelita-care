import { isRealDate } from "./schema-utils";

// /kunjungan/jadwal keeps its state in the URL (PRD 6.3), so the list is
// rendered on the server. Dates are "YYYY-MM-DD" in Jakarta time; the math
// below runs in UTC so no timezone shifts a day.

export const JADWAL_TABS = ["hari", "akan_datang", "selesai", "terlambat"] as const;
export type JadwalTab = (typeof JADWAL_TABS)[number];
export type JadwalQuery = { tanggal: string; tab: JadwalTab };

type SearchParams = Record<string, string | string[] | undefined>;

/** Allow-listed query: unknown tabs and fake dates fall back to today's tab. */
export function parseJadwalQuery(params: SearchParams, today: string): JadwalQuery {
  const { tanggal, tab } = params;
  return {
    tanggal: typeof tanggal === "string" && isRealDate(tanggal) ? tanggal : today,
    tab: JADWAL_TABS.find((t) => t === tab) ?? "hari",
  };
}

export function jadwalHref({ tanggal, tab }: JadwalQuery): string {
  const tabParam = tab === "hari" ? "" : `&tab=${tab}`;
  return `/kunjungan/jadwal?tanggal=${tanggal}${tabParam}`;
}

const toDate = (tanggal: string) => new Date(`${tanggal}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);

export function geserHari(tanggal: string, days: number): string {
  const date = toDate(tanggal);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** Monday to Sunday of the week holding `tanggal`. */
export function mingguDari(tanggal: string): string[] {
  const fromMonday = (toDate(tanggal).getUTCDay() + 6) % 7;
  const monday = geserHari(tanggal, -fromMonday);
  return Array.from({ length: 7 }, (_, i) => geserHari(monday, i));
}

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const bulanTahun = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const tanggalBulan = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

/** { hari: "Rab", tanggal: "18" } for the week strip. */
export function hariPendek(tanggal: string): { hari: string; tanggal: string } {
  const date = toDate(tanggal);
  return { hari: HARI[date.getUTCDay()], tanggal: String(date.getUTCDate()) };
}

/** "November 2026". */
export function judulBulan(tanggal: string): string {
  return bulanTahun.format(toDate(tanggal));
}

/** "Rab, 18 Nov". */
export function tanggalPendek(tanggal: string): string {
  return `${hariPendek(tanggal).hari}, ${tanggalBulan.format(toDate(tanggal))}`;
}

const hariPanjang = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" });
const tanggalBulanTahun = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "Rabu, 18 Nov 2026". */
export function tanggalLengkap(tanggal: string): string {
  const date = toDate(tanggal);
  return `${hariPanjang.format(date)}, ${tanggalBulanTahun.format(date)}`;
}
