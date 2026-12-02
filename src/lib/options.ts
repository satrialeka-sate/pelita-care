// Semua pilihan dropdown + label Indonesia ada di file ini (PRD bagian 7).
// Daftar bertanda "usulan" belum dikonfirmasi klien: disimpan sebagai text
// tanpa CHECK di database, jadi cukup ubah di sini.

export type Option = { readonly value: string; readonly label: string };

export const PRIORITAS = [
  { value: "P1", label: "Sangat Tinggi" },
  { value: "P2", label: "Tinggi" },
  { value: "P3", label: "Sedang" },
  { value: "P4", label: "Pantau Rutin" },
] as const;

export type Prioritas = (typeof PRIORITAS)[number]["value"];

export function prioritasLabel(value: Prioritas): string {
  const item = PRIORITAS.find((p) => p.value === value)!;
  return `${item.value} · ${item.label}`;
}

// ---- dijaga CHECK di database (harus sama persis dengan migrasi) ----

export const STATUS_LANSIA = [
  { value: "aktif", label: "Aktif" },
  { value: "pindah", label: "Pindah" },
  { value: "meninggal", label: "Meninggal" },
  { value: "tidak_aktif", label: "Tidak Aktif" },
] as const satisfies readonly Option[];

export const JENIS_KELAMIN = [
  { value: "L", label: "Laki-laki" },
  { value: "P", label: "Perempuan" },
] as const satisfies readonly Option[];

export const TINGKAT_KONDISI = [
  { value: "ringan", label: "Ringan" },
  { value: "sedang", label: "Sedang" },
  { value: "berat", label: "Berat" },
] as const satisfies readonly Option[];

export const RT = (["01", "02", "03", "04", "05", "06", "07", "08"] as const).map((rt) => ({
  value: rt,
  label: `RT ${rt}`,
}));

// ---- text di database ----

export const STATUS_TINGGAL = [
  { value: "sendiri", label: "Tinggal sendiri" },
  { value: "pasangan_lansia", label: "Bersama pasangan lansia" },
  { value: "keluarga", label: "Bersama keluarga" },
  { value: "lainnya", label: "Lainnya" },
] as const satisfies readonly Option[];

/** Usulan: daftar faskes belum diberikan klien. */
export const FASKES_RUJUKAN = [
  { value: "Puskesmas Cempaka Putih", label: "Puskesmas Cempaka Putih" },
  { value: "RS Islam Jakarta", label: "RS Islam Jakarta" },
  { value: "Lainnya", label: "Lainnya" },
] as const satisfies readonly Option[];

/** Usulan (PRD 7 no. 23). */
export const STATUS_JAMINAN = [
  { value: "bpjs_pbi", label: "BPJS PBI" },
  { value: "bpjs_mandiri", label: "BPJS Mandiri" },
  { value: "asn_pensiunan", label: "ASN / Pensiunan" },
  { value: "tidak_ada", label: "Tidak ada" },
  { value: "lainnya", label: "Lainnya" },
] as const satisfies readonly Option[];

export const MOBILITAS = [
  { value: "mandiri", label: "Mandiri" },
  { value: "bantuan_sebagian", label: "Perlu bantuan sebagian" },
  { value: "alat_bantu", label: "Pakai alat bantu" },
  { value: "terbaring", label: "Terbaring" },
] as const satisfies readonly Option[];

export const RISIKO_JATUH = [
  { value: "rendah", label: "Rendah" },
  { value: "sedang", label: "Sedang" },
  { value: "tinggi", label: "Tinggi" },
] as const satisfies readonly Option[];

export const ALAT_BANTU = [
  { value: "tidak_ada", label: "Tidak ada" },
  { value: "tongkat", label: "Tongkat" },
  { value: "walker", label: "Walker" },
  { value: "kursi_roda", label: "Kursi roda" },
  { value: "alat_dengar", label: "Alat bantu dengar" },
  { value: "kacamata", label: "Kacamata" },
] as const satisfies readonly Option[];

export const SUMBER_PENDAPATAN = [
  { value: "pensiun", label: "Pensiun" },
  { value: "bantuan_keluarga", label: "Bantuan keluarga" },
  { value: "usaha_pekerjaan", label: "Usaha / pekerjaan" },
  { value: "bantuan_sosial", label: "Bantuan sosial" },
  { value: "tabungan_aset", label: "Tabungan / aset" },
  { value: "tidak_ada", label: "Tidak ada" },
  { value: "lainnya", label: "Lainnya" },
] as const satisfies readonly Option[];

export const RENTANG_PENDAPATAN = [
  { value: "tidak_ada", label: "Tidak ada" },
  { value: "kurang_1jt", label: "< Rp1 juta" },
  { value: "1_2jt", label: "Rp1–2 juta" },
  { value: "2_3_5jt", label: "Rp2–3,5 juta" },
  { value: "lebih_3_5jt", label: "> Rp3,5 juta" },
] as const satisfies readonly Option[];

/** Usulan (PRD 7 no. 38). */
export const PENANGGUNG_BIAYA = [
  { value: "sendiri", label: "Sendiri" },
  { value: "pasangan", label: "Pasangan" },
  { value: "anak", label: "Anak" },
  { value: "kerabat", label: "Kerabat" },
  { value: "lainnya", label: "Lainnya" },
] as const satisfies readonly Option[];

export const KONDISI_EKONOMI = [
  { value: "cukup", label: "Cukup" },
  { value: "rentan", label: "Rentan" },
  { value: "kurang_mampu", label: "Kurang mampu" },
] as const satisfies readonly Option[];

/** Saran untuk isian bebas (PRD 7 no. 40); nilai lain tetap boleh. */
export const STATUS_BANSOS = [
  { value: "PKH", label: "PKH" },
  { value: "BPNT", label: "BPNT" },
  { value: "BLT", label: "BLT" },
  { value: "belum menerima", label: "Belum menerima" },
  { value: "sedang diajukan", label: "Sedang diajukan" },
] as const satisfies readonly Option[];

export const PEMBERI_PERSETUJUAN = [
  { value: "lansia_sendiri", label: "Lansia sendiri" },
  { value: "wali", label: "Wali" },
] as const satisfies readonly Option[];
