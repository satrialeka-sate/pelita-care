import type { LansiaDetail } from "@/lib/data/lansia";
import { formatTanggal } from "@/lib/format";
import { LANSIA_FIELDS, optionLabel, type LansiaField } from "@/lib/lansia-fields";
import { maskNik, maskPhone } from "@/lib/mask";

export type DetailRow = {
  label: string;
  value: string;
  /** Masked or restricted value: shown with a lock icon (PRD 8.11). */
  locked?: true;
  /** Emergency phone confirmed by a volunteer. */
  verified?: boolean;
  /** danger: red value; muted: grey "Belum diisi" (Revisi 1 §5.5). */
  tone?: "danger" | "muted";
};

export type DetailSection = {
  id: "identitas" | "alamat" | "kontak" | "kesehatan" | "kebutuhan" | "ekonomi";
  title: string;
  subtitle: string;
  locked?: true;
  rows: DetailRow[];
};

const BELUM_DIISI = "Belum diisi";
const DATE_COLUMNS = new Set(["tanggal_pendataan", "tanggal_lahir", "tanggal_kunjungan_terakhir", "tanggal_foto"]);

const byNo = (no: number) => LANSIA_FIELDS.find((f) => f.no === no)!;
const AGAMA = LANSIA_FIELDS.find((f) => f.label === "Agama")!;
const range = (from: number, to: number) =>
  LANSIA_FIELDS.filter((f) => f.no !== null && f.no >= from && f.no <= to);

type ColumnSource = Extract<LansiaField["source"], { kind: "column" }>;

/**
 * Display value of a plain column field (masking applied here, on the
 * server). Only called for the column fields listed in buildDetailSections.
 */
/** null when the field is empty. */
function columnValue(field: LansiaField, lansia: LansiaDetail): string | null {
  const { column } = field.source as ColumnSource;
  const raw = lansia[column];
  if (raw === null || raw === "" || (Array.isArray(raw) && raw.length === 0)) return null;
  if (column === "nik") return maskNik(lansia.nik);
  if (column === "usia") return `${lansia.usia} tahun (otomatis)`;
  if (DATE_COLUMNS.has(column)) return formatTanggal(raw as string);
  return optionLabel(field, raw as string | string[]);
}

function columnRow(field: LansiaField, lansia: LansiaDetail): DetailRow {
  const value = columnValue(field, lansia);
  const row: DetailRow = value === null ? { label: field.label, value: BELUM_DIISI, tone: "muted" } : { label: field.label, value };
  if (field.sensitive) row.locked = true;
  return row;
}

function kontakSection(lansia: LansiaDetail): DetailSection {
  const rows = lansia.kontak.flatMap((k): DetailRow[] => [
    { label: `Kontak ${k.urutan}`, value: k.nama },
    { label: "Hubungan", value: k.hubungan },
    { label: `No. HP kontak ${k.urutan}`, value: maskPhone(k.no_hp), locked: true, verified: k.terverifikasi },
  ]);
  let subtitle = "Belum ada kontak";
  if (lansia.kontak.length > 0) {
    subtitle = lansia.kontak.every((k) => k.terverifikasi) ? "Sudah diverifikasi" : "Belum semua diverifikasi";
  }
  return { id: "kontak", title: "Kontak Darurat", subtitle, rows };
}

function needRow(field: LansiaField, lansia: LansiaDetail): DetailRow {
  // Needs live in the "need" source kind (flag + note); see lansia-fields.ts.
  const { flag, note } = field.source as Extract<LansiaField["source"], { kind: "need" }>;
  const label = field.label.replace(/^Kebutuhan /, "");
  if (!lansia[flag]) return { label, value: "Tidak" };
  return { label, value: (lansia[note] as string | null) || "Ya" };
}

/**
 * The six label-value groups of the detail page (PRD 5.4), built from the
 * field registry. Runs on the server: masked values are produced here, so
 * the full NIK / phone numbers never appear in these rows.
 */
export function buildDetailSections(lansia: LansiaDetail): DetailSection[] {
  const kesehatan = range(22, 28).map((f) => columnRow(f, lansia));
  for (const r of kesehatan) {
    if ((r.label === "Tingkat Kondisi" && lansia.tingkat_kondisi === "berat") ||
        (r.label === "Risiko Jatuh" && lansia.risiko_jatuh === "tinggi")) {
      r.tone = "danger";
    }
  }

  return [
    {
      id: "identitas",
      title: "Identitas & Status",
      subtitle: "Data pokok lansia",
      // Agama (#119) is unnumbered; the client wants it right after Usia.
      rows: [...range(1, 9), AGAMA].map((f) => columnRow(f, lansia)),
    },
    {
      id: "alamat",
      title: "Alamat & Tempat Tinggal",
      subtitle: "Lokasi dan kondisi tinggal",
      rows: [
        columnRow(byNo(10), lansia),
        { label: "RT / RW", value: `${lansia.rt ?? "–"} / ${lansia.rw}` },
        ...range(13, 15).map((f) => columnRow(f, lansia)),
      ],
    },
    kontakSection(lansia),
    { id: "kesehatan", title: "Kesehatan", subtitle: "Skrining, bukan diagnosis", rows: kesehatan },
    {
      id: "kebutuhan",
      title: "Kebutuhan",
      subtitle: "Kebutuhan yang perlu dibantu",
      rows: range(29, 34).map((f) => needRow(f, lansia)),
    },
    {
      id: "ekonomi",
      title: "Ekonomi & Bantuan",
      subtitle: "Data sensitif",
      locked: true,
      rows: range(35, 40).map((f) => columnRow(f, lansia)),
    },
  ];
}
