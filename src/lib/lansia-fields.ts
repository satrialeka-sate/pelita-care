import type { Database } from "@/lib/database.types";
import * as O from "@/lib/options";
import type { Option } from "@/lib/options";

type LansiaColumn = keyof Database["public"]["Views"]["v_lansia"]["Row"];
type KontakPart = "nama" | "hubungan" | "no_hp";

/** Where a field's value lives. */
export type FieldSource =
  | { kind: "column"; column: LansiaColumn }
  | { kind: "need"; flag: LansiaColumn; note: LansiaColumn }
  | { kind: "contact"; urutan: 1 | 2; part: KontakPart };

export type LansiaField = {
  /** Column number in the client's spreadsheet; null for the consent extras. */
  no: number | null;
  label: string;
  /** Form step 1-8 (PRD 5.5); null when not entered in the form. */
  step: number | null;
  source: FieldSource;
  options?: readonly Option[];
  /** Shown masked / with a lock icon (PRD 8.11). */
  sensitive?: true;
};

// Generic so each entry keeps its literal column name; the coverage guard
// below reads the actual entries, not the general FieldSource type.
const col = <C extends LansiaColumn>(column: C) => ({ kind: "column", column }) as const;
const need = <F extends LansiaColumn, N extends LansiaColumn>(flag: F, note: N) =>
  ({ kind: "need", flag, note }) as const;
const contact = (urutan: 1 | 2, part: KontakPart) => ({ kind: "contact", urutan, part }) as const;

/**
 * The single list of lansia profile fields, in the client's column order
 * (PRD 7). Form steps, the detail page and the later Excel / Google Sheets
 * export all read this list, so a new or renamed column is one edit here.
 */
const FIELDS = [
  { no: 1, label: "ID Lansia", step: null, source: col("kode") },
  { no: 2, label: "Tanggal Pendataan", step: 1, source: col("tanggal_pendataan") },
  { no: 3, label: "Status", step: 1, source: col("status"), options: O.STATUS_LANSIA },
  { no: 4, label: "Nama Lengkap", step: 1, source: col("nama_lengkap") },
  { no: 5, label: "Nama Panggilan", step: 1, source: col("nama_panggilan") },
  { no: 6, label: "NIK KTP", step: 1, source: col("nik"), sensitive: true },
  { no: 7, label: "Jenis Kelamin", step: 1, source: col("jenis_kelamin"), options: O.JENIS_KELAMIN },
  { no: 8, label: "Tanggal Lahir", step: 1, source: col("tanggal_lahir") },
  { no: 9, label: "Usia", step: 1, source: col("usia") },
  // Added by the client on 8 Dec 2026 (#119): not in the original spreadsheet.
  { no: null, label: "Agama", step: 1, source: col("agama"), options: O.AGAMA },
  { no: 10, label: "Alamat Lengkap", step: 2, source: col("alamat") },
  { no: 11, label: "RT", step: 2, source: col("rt"), options: O.RT },
  { no: 12, label: "RW", step: 2, source: col("rw") },
  { no: 13, label: "Patokan Rumah", step: 2, source: col("patokan_rumah") },
  { no: 14, label: "Status Tinggal", step: 2, source: col("status_tinggal"), options: O.STATUS_TINGGAL },
  { no: 15, label: "Tinggal Bersama Siapa", step: 2, source: col("tinggal_bersama") },
  { no: 16, label: "Nama Kontak Darurat 1", step: 3, source: contact(1, "nama") },
  { no: 17, label: "Hubungan Kontak Darurat 1", step: 3, source: contact(1, "hubungan") },
  { no: 18, label: "No. HP Kontak Darurat 1", step: 3, source: contact(1, "no_hp"), sensitive: true },
  { no: 19, label: "Nama Kontak Darurat 2", step: 3, source: contact(2, "nama") },
  { no: 20, label: "Hubungan Kontak Darurat 2", step: 3, source: contact(2, "hubungan") },
  { no: 21, label: "No. HP Kontak Darurat 2", step: 3, source: contact(2, "no_hp"), sensitive: true },
  { no: 22, label: "Faskes Rujukan", step: 4, source: col("faskes_rujukan"), options: O.FASKES_RUJUKAN },
  { no: 23, label: "Status BPJS / Jaminan", step: 4, source: col("status_jaminan"), options: O.STATUS_JAMINAN },
  { no: 24, label: "Penyakit / Kondisi Saat Ini", step: 4, source: col("penyakit_kondisi") },
  { no: 25, label: "Tingkat Kondisi", step: 4, source: col("tingkat_kondisi"), options: O.TINGKAT_KONDISI },
  { no: 26, label: "Mobilitas", step: 4, source: col("mobilitas"), options: O.MOBILITAS },
  { no: 27, label: "Risiko Jatuh", step: 4, source: col("risiko_jatuh"), options: O.RISIKO_JATUH },
  { no: 28, label: "Alat Bantu", step: 4, source: col("alat_bantu"), options: O.ALAT_BANTU },
  { no: 29, label: "Kebutuhan Kesehatan", step: 5, source: need("butuh_kesehatan", "ket_kesehatan") },
  { no: 30, label: "Kebutuhan Pendampingan", step: 5, source: need("butuh_pendampingan", "ket_pendampingan") },
  { no: 31, label: "Kebutuhan Sosial / Emosional", step: 5, source: need("butuh_sosial", "ket_sosial") },
  { no: 32, label: "Kebutuhan Pangan", step: 5, source: need("butuh_pangan", "ket_pangan") },
  { no: 33, label: "Kebutuhan Transportasi", step: 5, source: need("butuh_transportasi", "ket_transportasi") },
  { no: 34, label: "Kebutuhan Rumah / Lingkungan", step: 5, source: need("butuh_rumah", "ket_rumah") },
  { no: 35, label: "Sumber Pendapatan Utama", step: 6, source: col("sumber_pendapatan_utama"), options: O.SUMBER_PENDAPATAN },
  { no: 36, label: "Sumber Pendapatan Tambahan", step: 6, source: col("sumber_pendapatan_tambahan"), options: O.SUMBER_PENDAPATAN },
  { no: 37, label: "Rentang Pendapatan / Bulan", step: 6, source: col("rentang_pendapatan"), options: O.RENTANG_PENDAPATAN, sensitive: true },
  { no: 38, label: "Penanggung Biaya Utama", step: 6, source: col("penanggung_biaya"), options: O.PENANGGUNG_BIAYA },
  { no: 39, label: "Kondisi Ekonomi Keluarga", step: 6, source: col("kondisi_ekonomi"), options: O.KONDISI_EKONOMI },
  { no: 40, label: "Status Bantuan Sosial", step: 6, source: col("status_bansos"), options: O.STATUS_BANSOS },
  { no: 41, label: "Prioritas Pelayanan", step: 7, source: col("prioritas"), options: O.PRIORITAS },
  { no: 42, label: "Alasan Prioritas", step: 7, source: col("alasan_prioritas") },
  { no: 43, label: "Tanggal Kunjungan Terakhir", step: 7, source: col("tanggal_kunjungan_terakhir") },
  { no: 44, label: "PIC / Relawan", step: 7, source: col("pic_relawan_id") },
  { no: 45, label: "Catatan Terbatas", step: 7, source: col("catatan_terbatas"), sensitive: true },
  { no: 46, label: "Foto Terakhir", step: 8, source: col("foto_path") },
  { no: 47, label: "Tanggal Foto", step: 8, source: col("tanggal_foto") },
  { no: null, label: "Setuju Didata", step: 8, source: col("setuju_didata") },
  { no: null, label: "Setuju Difoto", step: 8, source: col("setuju_difoto") },
  { no: null, label: "Setuju Kontak Dihubungi", step: 8, source: col("setuju_kontak") },
  { no: null, label: "Pemberi Persetujuan", step: 8, source: col("pemberi_persetujuan"), options: O.PEMBERI_PERSETUJUAN },
] as const satisfies readonly LansiaField[];

export const LANSIA_FIELDS: readonly LansiaField[] = FIELDS;

// Compile-time guard: every lansia column except bookkeeping ones must be
// reachable from the registry, so a new migration column cannot be forgotten
// in the form, the detail page or the export.
type Source = (typeof FIELDS)[number]["source"];
type CoveredColumn = Extract<Source, { kind: "column" }>["column"] | Extract<Source, { kind: "need" }>["flag" | "note"];
// data_lengkap is derived by v_lansia (Revisi 1 §5.2); foto_thumb_path is the
// profile photo's thumbnail (#122).
type Bookkeeping = "id" | "created_at" | "updated_at" | "data_lengkap" | "foto_thumb_path";
type Uncovered = Exclude<LansiaColumn, CoveredColumn | Bookkeeping>;
type AssertNone<T extends never> = T;
/** Fails type checking (naming the column) if a lansia column is missing. */
export type AllLansiaColumnsCovered = AssertNone<Uncovered>;

/** Field that stores a given lansia column (a need matches flag or note). */
export function fieldByColumn(column: string): LansiaField | undefined {
  return LANSIA_FIELDS.find(({ source }) =>
    source.kind === "column"
      ? source.column === column
      : source.kind === "need" && (source.flag === column || source.note === column),
  );
}

/**
 * Indonesian label for a stored value. Values no longer in the option list
 * (saved before the client changed it) are shown as-is, never dropped.
 */
export function optionLabel(field: LansiaField, value: string | readonly string[] | null): string {
  if (value === null) return "";
  if (Array.isArray(value)) return value.map((v) => optionLabel(field, v)).join(", ");
  const single = value as string;
  return field.options?.find((o) => o.value === single)?.label ?? single;
}

/** Column headers for an export, in the client's order. */
export function exportHeader(): string[] {
  return LANSIA_FIELDS.map((f) => f.label);
}
