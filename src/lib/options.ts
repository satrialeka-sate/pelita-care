// Semua pilihan dropdown + label Indonesia ada di file ini (PRD bagian 7).
// Daftar bertanda "usulan" belum dikonfirmasi klien: disimpan sebagai text
// tanpa CHECK di database, jadi cukup ubah di sini.

export type Option = { readonly value: string; readonly label: string; readonly description?: string };

export const PRIORITAS = [
  { value: "P1", label: "Sangat Tinggi", description: "Kondisi berat atau tanpa dukungan. Segera ditindaklanjuti." },
  { value: "P2", label: "Tinggi", description: "Kondisi sedang, dukungan terbatas." },
  { value: "P3", label: "Sedang", description: "Relatif stabil, ada kebutuhan berkala." },
  { value: "P4", label: "Pantau Rutin", description: "Mandiri, dukungan keluarga memadai." },
] as const;

export type Prioritas = (typeof PRIORITAS)[number]["value"];

export const isPrioritas = (value: unknown): value is Prioritas => PRIORITAS.some((p) => p.value === value);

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

/**
 * #119 (client, 8 Dec 2026): only the six religions recognised in Indonesia.
 * Must match the CHECK on lansia.agama.
 */
export const AGAMA = [
  { value: "islam", label: "Islam" },
  { value: "kristen", label: "Kristen" },
  { value: "katolik", label: "Katolik" },
  { value: "hindu", label: "Hindu" },
  { value: "buddha", label: "Buddha" },
  { value: "konghucu", label: "Konghucu" },
] as const satisfies readonly Option[];

export const TINGKAT_KONDISI = [
  { value: "ringan", label: "Ringan", description: "Mandiri, keluhan ringan." },
  { value: "sedang", label: "Sedang", description: "Perlu pendampingan sebagian." },
  { value: "berat", label: "Berat", description: "Butuh bantuan rutin." },
] as const satisfies readonly Option[];

export const RT = (["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"] as const).map((rt) => ({
  value: rt,
  label: `RT ${rt}`,
}));

// ---- text di database ----

export const STATUS_TINGGAL = [
  { value: "sendiri", label: "Tinggal sendiri", description: "Tidak ada keluarga serumah." },
  { value: "pasangan_lansia", label: "Bersama pasangan lansia", description: "Berdua dengan pasangan lansia." },
  { value: "keluarga", label: "Bersama keluarga", description: "Dengan anak, cucu, atau kerabat." },
  { value: "lainnya", label: "Lainnya", description: "Misalnya dengan pendamping." },
] as const satisfies readonly Option[];

/** The six needs of a lansia (butuh_* columns), in PRD order (Revisi 1 §7.5). */
export const KEBUTUHAN_LANSIA = [
  { value: "kesehatan", label: "Kesehatan/obat" },
  { value: "pendampingan", label: "Pendampingan" },
  { value: "pangan", label: "Pangan" },
  { value: "sosial", label: "Sosial/emosional" },
  { value: "transportasi", label: "Transportasi" },
  { value: "rumah", label: "Rumah/lingkungan" },
] as const satisfies readonly Option[];

/**
 * Usulan (Revisi 1 §7.6), belum dikonfirmasi klien: from 15 days without a
 * visit a lansia turns yellow, after 30 days red.
 */
export const BATAS_KUNJUNGAN = { kuning: 15, merah: 30 } as const;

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
  { value: "cukup", label: "Cukup", description: "Kebutuhan dasar terpenuhi." },
  { value: "rentan", label: "Rentan", description: "Kadang kekurangan." },
  { value: "kurang_mampu", label: "Kurang mampu", description: "Kebutuhan dasar sering tidak terpenuhi." },
] as const satisfies readonly Option[];

/** Saran untuk isian bebas (PRD 7 no. 40); nilai lain tetap boleh. */
export const STATUS_BANSOS = [
  { value: "PKH", label: "PKH" },
  { value: "BPNT", label: "BPNT" },
  { value: "BLT", label: "BLT" },
  { value: "belum menerima", label: "Belum menerima" },
  { value: "sedang diajukan", label: "Sedang diajukan" },
] as const satisfies readonly Option[];

/** Usulan (Figma 1.6 langkah 3); kolom bebas, jadi nilai = label. */
export const HUBUNGAN_KONTAK = [
  "Anak",
  "Cucu",
  "Menantu",
  "Pasangan",
  "Saudara",
  "Tetangga / Ketua RT",
  "Lainnya",
].map((v) => ({ value: v, label: v })) satisfies readonly Option[];

export const PEMBERI_PERSETUJUAN = [
  { value: "lansia_sendiri", label: "Lansia sendiri" },
  { value: "wali", label: "Wali" },
] as const satisfies readonly Option[];

// ------------------------------------------------ Modul 2 · Kunjungan (PRD 6)

export const JENIS_KUNJUNGAN = [
  { value: "rutin", label: "Kunjungan rutin" },
  { value: "tindak_lanjut", label: "Tindak lanjut" },
  { value: "antar_berobat", label: "Antar berobat" },
  { value: "darurat", label: "Darurat" },
] as const satisfies readonly Option[];

/** Rencana kegiatan (6.2) and kegiatan yang dilakukan (6.4) share this list. */
export const KEGIATAN_KUNJUNGAN = [
  { value: "ngobrol", label: "Berkunjung & ngobrol" },
  { value: "cek_kesehatan", label: "Menanyakan kondisi kesehatan" },
  { value: "ingatkan_berobat", label: "Mengingatkan jadwal berobat" },
  { value: "bantu_kebutuhan", label: "Membantu kebutuhan kecil sehari-hari" },
  { value: "hubungi_keluarga", label: "Menghubungi keluarga bila perlu" },
] as const satisfies readonly Option[];

/** Stored only; reminders are not sent in this phase. */
export const PENGINGAT = [
  { value: "h_1", label: "1 hari sebelum" },
  { value: "j_2", label: "2 jam sebelum" },
  { value: "tidak_perlu", label: "Tidak perlu" },
] as const satisfies readonly Option[];

/** Every 30 minutes from 07.00 to 20.00: value "HH:MM", label "HH.MM". */
export const JAM_KUNJUNGAN: readonly Option[] = Array.from({ length: 27 }, (_, i) => {
  const hh = String(7 + Math.floor(i / 2)).padStart(2, "0");
  const mm = i % 2 ? "30" : "00";
  return { value: `${hh}:${mm}`, label: `${hh}.${mm}` };
});

export const KEHADIRAN = [
  { value: "bertemu", label: "Bertemu langsung" },
  { value: "tidak_di_rumah", label: "Tidak di rumah" },
  { value: "ditunda", label: "Ditunda" },
] as const satisfies readonly Option[];

export const KONDISI_KUNJUNGAN = [
  { value: "baik", label: "Baik", description: "Sehat dan tenang." },
  { value: "perlu_perhatian", label: "Perlu perhatian", description: "Ada keluhan atau kebutuhan baru." },
  { value: "darurat", label: "Darurat", description: "Segera telepon 112/119." },
] as const satisfies readonly Option[];

export const KEBUTUHAN_BARU = [
  { value: "kesehatan", label: "Kesehatan/obat" },
  { value: "pangan", label: "Pangan" },
  { value: "transportasi", label: "Transportasi" },
  { value: "pendampingan", label: "Pendampingan" },
  { value: "sosial", label: "Sosial/emosional" },
  { value: "alat_bantu", label: "Alat bantu" },
  { value: "rumah", label: "Rumah" },
] as const satisfies readonly Option[];

/** Stored for the coordinator; never changes the lansia's priority (PRD 6.4). */
export const REKOMENDASI_PRIORITAS = [
  { value: "tetap", label: "Tetap" },
  { value: "naikkan", label: "Naikkan" },
  { value: "turunkan", label: "Turunkan" },
] as const satisfies readonly Option[];
