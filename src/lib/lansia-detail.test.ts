import { describe, expect, it } from "vitest";
import { lansiaDetail } from "@/test/fixtures";
import { buildDetailSections, type DetailSection } from "./lansia-detail";

const section = (sections: DetailSection[], id: DetailSection["id"]) => sections.find((s) => s.id === id)!;
const row = (s: DetailSection, label: string) => s.rows.find((r) => r.label === label);
const values = (s: DetailSection) => Object.fromEntries(s.rows.map((r) => [r.label, r.value]));

describe("buildDetailSections (PRD 5.4: label-value groups)", () => {
  it("returns the six row groups in PRD order", () => {
    expect(buildDetailSections(lansiaDetail()).map((s) => [s.id, s.title])).toEqual([
      ["identitas", "Identitas & Status"],
      ["alamat", "Alamat & Tempat Tinggal"],
      ["kontak", "Kontak Darurat"],
      ["kesehatan", "Kesehatan"],
      ["kebutuhan", "Kebutuhan"],
      ["ekonomi", "Ekonomi & Bantuan"],
    ]);
  });

  it("formats identity values with labels from the field registry", () => {
    expect(values(section(buildDetailSections(lansiaDetail()), "identitas"))).toEqual({
      "ID Lansia": "PC-RW03-0001",
      "Tanggal Pendataan": "3 Nov 2026",
      Status: "Aktif",
      "Nama Lengkap": "Siti Aminah",
      "Nama Panggilan": "Mbah Siti",
      "NIK KTP": "9999 •••• •••• 0001",
      "Jenis Kelamin": "Perempuan",
      "Tanggal Lahir": "12 Mar 1945",
      Usia: "81 tahun (otomatis)",
      Agama: "Islam",
    });
  });

  // PRD 8.11: the full NIK must never reach the rendered page.
  it("masks the NIK and marks it locked", () => {
    const nik = row(section(buildDetailSections(lansiaDetail()), "identitas"), "NIK KTP")!;
    expect(nik).toMatchObject({ value: "9999 •••• •••• 0001", locked: true });
    expect(JSON.stringify(buildDetailSections(lansiaDetail()))).not.toContain("9999010101450001");
  });

  // Revisi 1 §5.5: empty fields read "Belum diisi" in grey.
  it("shows 'Belum diisi' (muted) for empty values, including dates and lists", () => {
    const s = buildDetailSections(
      lansiaDetail({ nik: null, nama_panggilan: null, tinggal_bersama: null, tanggal_lahir: null, alat_bantu: [] }),
    );
    for (const [id, label] of [
      ["identitas", "NIK KTP"],
      ["identitas", "Nama Panggilan"],
      ["identitas", "Tanggal Lahir"],
      ["alamat", "Tinggal Bersama Siapa"],
      ["kesehatan", "Alat Bantu"],
    ] as const) {
      expect(row(section(s, id), label), label).toMatchObject({ value: "Belum diisi", tone: "muted" });
    }
  });

  it("shows 'RT –/03' when the RT is empty", () => {
    const s = buildDetailSections(lansiaDetail({ rt: null }));
    expect(row(section(s, "alamat"), "RT / RW")?.value).toBe("– / 03");
  });

  it("combines RT and RW into one row", () => {
    const alamat = section(buildDetailSections(lansiaDetail()), "alamat");
    expect(row(alamat, "RT / RW")?.value).toBe("01 / 03");
    expect(row(alamat, "RT")).toBeUndefined();
    expect(row(alamat, "Status Tinggal")?.value).toBe("Tinggal sendiri");
  });

  describe("Kontak Darurat", () => {
    it("lists each contact with a masked phone and its verified flag", () => {
      const kontak = section(buildDetailSections(lansiaDetail()), "kontak");
      expect(kontak.rows).toEqual([
        { label: "Kontak 1", value: "Agus Setiawan" },
        { label: "Hubungan", value: "anak" },
        { label: "No. HP kontak 1", value: "0800 •••• 0001", locked: true, verified: true },
        { label: "Kontak 2", value: "Lina Marlina" },
        { label: "Hubungan", value: "tetangga" },
        { label: "No. HP kontak 2", value: "0800 •••• 0002", locked: true, verified: false },
      ]);
      expect(JSON.stringify(kontak)).not.toContain("080022220001");
    });

    it.each([
      [[true, true], "Sudah diverifikasi"],
      [[true, false], "Belum semua diverifikasi"],
    ])("subtitle reflects verification %j -> %s", (flags, subtitle) => {
      const base = lansiaDetail();
      const kontak = base.kontak.map((k, i) => ({ ...k, terverifikasi: flags[i] }));
      expect(section(buildDetailSections({ ...base, kontak }), "kontak").subtitle).toBe(subtitle);
    });

    it("says so when there is no contact (corner case: data from before the rule)", () => {
      const kontak = section(buildDetailSections(lansiaDetail({ kontak: [] })), "kontak");
      expect(kontak.subtitle).toBe("Belum ada kontak");
      expect(kontak.rows).toEqual([]);
    });
  });

  it("flags heavy condition and high fall risk in red (Figma 1.5)", () => {
    const kesehatan = section(buildDetailSections(lansiaDetail()), "kesehatan");
    expect(row(kesehatan, "Tingkat Kondisi")).toMatchObject({ value: "Berat", tone: "danger" });
    expect(row(kesehatan, "Risiko Jatuh")).toMatchObject({ value: "Tinggi", tone: "danger" });
    expect(row(kesehatan, "Mobilitas")).toEqual({ label: "Mobilitas", value: "Terbaring" });
    expect(row(kesehatan, "Alat Bantu")?.value).toBe("Kursi roda, Kacamata");
    expect(kesehatan.subtitle).toBe("Skrining, bukan diagnosis");
  });

  it("does not flag light conditions", () => {
    const kesehatan = section(
      buildDetailSections(lansiaDetail({ tingkat_kondisi: "ringan", risiko_jatuh: "rendah" })),
      "kesehatan",
    );
    expect(row(kesehatan, "Tingkat Kondisi")?.tone).toBeUndefined();
    expect(row(kesehatan, "Risiko Jatuh")?.tone).toBeUndefined();
  });

  it("shows each need as its note, 'Ya' without a note, or 'Tidak'", () => {
    expect(values(section(buildDetailSections(lansiaDetail()), "kebutuhan"))).toEqual({
      Kesehatan: "Kontrol tekanan darah rutin",
      Pendampingan: "Ya",
      "Sosial / Emosional": "Tidak",
      Pangan: "Makan siang setiap hari",
      Transportasi: "Tidak",
      "Rumah / Lingkungan": "Tidak",
    });
  });

  it("marks the economy group and the income range as locked (PRD 8.11)", () => {
    const ekonomi = section(buildDetailSections(lansiaDetail()), "ekonomi");
    expect(ekonomi.locked).toBe(true);
    expect(row(ekonomi, "Rentang Pendapatan / Bulan")).toMatchObject({ value: "< Rp1 juta", locked: true });
    expect(row(ekonomi, "Status Bantuan Sosial")?.value).toBe("PKH");
    expect(row(ekonomi, "Sumber Pendapatan Tambahan")?.value).toBe("Belum diisi");
  });

  it("keeps an unknown legacy option value visible", () => {
    const s = buildDetailSections(lansiaDetail({ status_jaminan: "jamkesda" }));
    expect(row(section(s, "kesehatan"), "Status BPJS / Jaminan")?.value).toBe("jamkesda");
  });

  it("shows usia as 'Belum diisi' when unknown", () => {
    const s = buildDetailSections(lansiaDetail({ usia: null }));
    expect(row(section(s, "identitas"), "Usia")?.value).toBe("Belum diisi");
  });
});
