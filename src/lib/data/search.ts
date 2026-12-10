const MAX_LENGTH = 50;

// Characters with a meaning in PostgREST filter syntax: , separates
// conditions, () group them, * and % are wildcards, quotes and backslash
// escape. Removing them keeps user text a plain literal. [OWASP A03:2021]
const FILTER_SYNTAX = /[,()*%"'\\]/g;

const RT_QUERY = /^(?:rt\s*)?0?(10|[1-9])$/i;

/**
 * Builds the `or()` filter for the lansia search box (PRD 5.3): full name,
 * nickname or kode contains the text, or the text names an RT (1-10, #131).
 * Returns null when nothing searchable remains.
 */
export function toSearchFilter(raw: string): string | null {
  const text = raw.replace(FILTER_SYNTAX, "").replace(/\s+/g, " ").trim().slice(0, MAX_LENGTH);
  if (!text) return null;

  const conditions = ["nama_lengkap", "nama_panggilan", "kode"].map(
    (column) => `${column}.ilike.*${text}*`,
  );
  const rt = RT_QUERY.exec(text);
  if (rt) conditions.push(`rt.eq.${rt[1].padStart(2, "0")}`);
  return conditions.join(",");
}
