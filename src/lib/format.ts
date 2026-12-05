// Display formats from PRD 8.12. Intl's id-ID locale already produces
// "18 Nov 2026" ("Agu", "Mei", …), so no date library is needed.

const DASH = "—";

const tanggalFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

/** "18 Nov 2026" for a date ("2026-11-18") or timestamp, in Jakarta time. */
export function formatTanggal(value: string | null | undefined): string {
  if (!value) return DASH;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? DASH : tanggalFormat.format(date);
}

/** "09.00" for a Postgres time ("09:00:00"). */
export function formatJam(value: string | null): string {
  const match = value ? /^(\d{2}):(\d{2})/.exec(value) : null;
  return match ? `${match[1]}.${match[2]}` : DASH;
}

/** "78 th" on cards. */
export function usiaLabel(usia: number | null): string {
  return usia === null ? DASH : `${usia} th`;
}

/** Two-letter avatar: first letters of the first two words, or the first two letters of a single name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];
  return letters.toUpperCase();
}

const isoDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

/** Today's date in Jakarta as "YYYY-MM-DD" (the value of a date input). */
export function todayJakarta(now: Date = new Date()): string {
  return isoDateFormat.format(now);
}

/**
 * Rule 8.2: full years from a "YYYY-MM-DD" birth date to `today`. Null while
 * the date is empty, malformed or in the future (the form shows nothing yet).
 */
export function hitungUsia(lahir: string, today: string): number | null {
  const pattern = /^(\d{4})-(\d{2})-(\d{2})$/;
  const birth = pattern.exec(lahir);
  const now = pattern.exec(today);
  if (!birth || !now || lahir > today) return null;
  const years = Number(now[1]) - Number(birth[1]);
  const birthdayReached = `${now[2]}${now[3]}` >= `${birth[2]}${birth[3]}`;
  return birthdayReached ? years : years - 1;
}

/** "RT 05", or "RT –" when the RT is not filled in yet (Revisi 1 §5.5). */
export function rtLabel(rt: string | null): string {
  return `RT ${rt ?? "–"}`;
}
