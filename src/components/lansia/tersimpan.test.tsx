import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTersimpan, type LansiaRingkas } from "./tersimpan";

const ID = "b0000000-0000-4000-8000-000000000001";
const siti: LansiaRingkas = {
  id: ID,
  nama_lengkap: "Siti Aminah",
  nama_panggilan: "Mbah Siti",
  rt: "05",
  rw: "03",
  prioritas: "P1",
  kurang: [],
  foto_url: null,
};

describe("DataTersimpan (PRD 5.6, Figma 1.7)", () => {
  it("confirms the save using the nickname", () => {
    render(<DataTersimpan lansia={siti} />);
    expect(screen.getByRole("heading", { level: 1, name: "Data lansia tersimpan" })).toBeInTheDocument();
    expect(screen.getByText("Data Mbah Siti sudah masuk.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Data lansia tersimpan");
  });

  it("shows the new photo as a square thumbnail (Revisi 1 §3.1)", () => {
    const { container } = render(<DataTersimpan lansia={{ ...siti, foto_url: "https://x/thumb" }} />);
    expect(container.querySelector("img")).toHaveClass("size-14", "rounded-xl");
  });

  it("falls back to the full name without a nickname", () => {
    render(<DataTersimpan lansia={{ ...siti, nama_panggilan: null }} />);
    expect(screen.getByText("Data Siti Aminah sudah masuk.")).toBeInTheDocument();
  });

  it("shows a summary card: initials, name, RT/RW and priority badge", () => {
    render(<DataTersimpan lansia={siti} />);
    const card = screen.getByRole("region", { name: "Siti Aminah" });
    expect(card).toHaveTextContent("SA");
    expect(card).toHaveTextContent("RT 05 · RW 03");
    expect(card).toHaveTextContent("P1 · Sangat Tinggi");
  });

  it("shows 'RT –' and 'Belum dinilai' for a lansia saved without them", () => {
    render(<DataTersimpan lansia={{ ...siti, rt: null, prioritas: null }} />);
    const card = screen.getByRole("region", { name: "Siti Aminah" });
    expect(card).toHaveTextContent("RT – · RW 03");
    expect(card).toHaveTextContent("Belum dinilai");
  });

  it("asks for a visit within 1-2 days for P1", () => {
    render(<DataTersimpan lansia={siti} />);
    expect(screen.getByRole("note")).toHaveTextContent("Langkah berikutnyaJadwalkan kunjungan dalam 1–2 hari.");
  });

  it.each(["P2", "P3", "P4"])("has no next-step box for %s", (prioritas) => {
    render(<DataTersimpan lansia={{ ...siti, prioritas }} />);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("offers the three follow-up actions", () => {
    render(<DataTersimpan lansia={siti} />);
    expect(screen.getByRole("link", { name: "Jadwalkan Kunjungan" })).toHaveAttribute(
      "href",
      `/kunjungan/baru?lansia=${ID}`,
    );
    expect(screen.getByRole("link", { name: "Lihat Profil Lansia" })).toHaveAttribute("href", `/database/lansia/${ID}`);
    expect(screen.getByRole("link", { name: "Kembali ke Daftar" })).toHaveAttribute("href", "/database/lansia");
  });
});

// Revisi 1 §5.5
describe("DataTersimpan for incomplete data", () => {
  const belum: LansiaRingkas = {
    ...siti,
    kurang: [
      { label: "Alamat lengkap", langkah: 2 },
      { label: "Tingkat kondisi", langkah: 4 },
    ],
  };

  it("says the data is saved but not complete and lists what is missing", () => {
    render(<DataTersimpan lansia={belum} />);
    expect(screen.getByRole("heading", { level: 1, name: "Data tersimpan, belum lengkap" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Isian yang masih kosong" });
    expect(list).toHaveTextContent("Alamat lengkap");
    expect(list).toHaveTextContent("Tingkat kondisi");
  });

  it("offers Lengkapi Sekarang (first missing step) and Nanti Saja", () => {
    render(<DataTersimpan lansia={belum} />);
    expect(screen.getByRole("link", { name: "Lengkapi Sekarang" })).toHaveAttribute(
      "href",
      `/database/lansia/${ID}/ubah?langkah=2`,
    );
    expect(screen.getByRole("link", { name: "Nanti Saja" })).toHaveAttribute("href", `/database/lansia/${ID}`);
    expect(screen.queryByRole("link", { name: "Kembali ke Daftar" })).not.toBeInTheDocument();
  });
});
