import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PanduanDatabase } from "./panduan";

const TITLES = [
  "Penggunaan",
  "Usia",
  "Kategori kesehatan",
  "Prioritas pelayanan",
  "Jangan hanya berdasarkan usia",
  "Privasi",
  "Persetujuan",
  "Kontak darurat",
  "Sumber pendapatan",
  "Kebutuhan",
  "Data yang tidak perlu",
];

describe("PanduanDatabase (PRD 5.8, Figma 1.8)", () => {
  it("shows the intro and the eleven guide cards in order", () => {
    render(<PanduanDatabase />);
    expect(screen.getByText("Baca sebelum mendata.")).toBeInTheDocument();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(TITLES);
    for (const title of TITLES) expect(screen.getByRole("region", { name: title })).toBeInTheDocument();
  });

  it("has no 'Darurat medis' card", () => {
    render(<PanduanDatabase />);
    expect(screen.queryByText(/darurat medis/i)).not.toBeInTheDocument();
  });

  it("uses the client's wording", () => {
    render(<PanduanDatabase />);
    expect(
      screen.getByText(
        "Satu baris untuk satu lansia. Gunakan ID unik, misalnya PC-RW03-0001. Isi data seperlunya dan perbarui setiap ada perubahan.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Kolom usia dihitung otomatis dari tanggal lahir.")).toBeInTheDocument();
    expect(
      screen.getByText("Verifikasi nomor aktif, hubungan dengan lansia, dan kesediaan kontak untuk dihubungi."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Jangan catat PIN, password, data rekening lengkap, atau informasi pribadi yang tidak relevan."),
    ).toBeInTheDocument();
  });

  it("explains P1–P4 with a tinted box each", () => {
    render(<PanduanDatabase />);
    const card = screen.getByRole("region", { name: "Prioritas pelayanan" });
    const items = within(card).getAllByRole("listitem");
    expect(items.map((li) => li.getAttribute("data-prioritas"))).toEqual(["P1", "P2", "P3", "P4"]);
    expect(items[0]).toHaveTextContent("P1 · Sangat Tinggi");
    expect(items[0]).toHaveTextContent("Perlu tindak lanjut segera.");
    expect(items[3]).toHaveTextContent("P4 · Pantau Rutin");
    expect(items[3]).toHaveTextContent("Relatif mandiri dan dukungan keluarga memadai; tetap dipantau berkala.");
  });

  it("lists the income sources and needs as chips", () => {
    render(<PanduanDatabase />);
    const sumber = within(screen.getByRole("region", { name: "Sumber pendapatan" })).getAllByRole("listitem");
    expect(sumber.map((li) => li.textContent)).toEqual([
      "Pensiun",
      "Bantuan anak/keluarga",
      "Usaha/pekerjaan",
      "Bantuan sosial",
      "Tabungan/aset",
      "Tidak ada penghasilan tetap",
      "Lainnya",
    ]);
    const kebutuhan = within(screen.getByRole("region", { name: "Kebutuhan" })).getAllByRole("listitem");
    expect(kebutuhan).toHaveLength(8);
    expect(kebutuhan.at(-1)).toHaveTextContent("Administrasi jaminan kesehatan");
  });
});
