import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LaporanTerkirim } from "./terkirim";

const props = {
  relawan: "Endah",
  tanggal: "2026-11-18",
  lansiaId: "b0000000-0000-4000-8000-000000000001",
};

describe("LaporanTerkirim (PRD 6.5, Figma 2.4)", () => {
  it("thanks Relawan 1 and lists the follow-ups as a summary only", () => {
    render(
      <LaporanTerkirim
        {...props}
        tindakLanjut={[
          { jenis: "transportasi", judul: "Antar berobat", keterangan: "Untuk tim Antar Lansia" },
          { jenis: "pangan", judul: "Bantuan pangan", keterangan: "Untuk tim Berbagi" },
          { jenis: "pendampingan", judul: "Pendampingan", keterangan: "Untuk koordinator relawan" },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Laporan terkirim" })).toBeInTheDocument();
    expect(screen.getByText("Terima kasih, Endah!")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tindak lanjut" })).toBeInTheDocument();
    expect(screen.getByText("Antar berobat")).toBeInTheDocument();
    expect(screen.getByText("Untuk tim Berbagi")).toBeInTheDocument();
    expect(screen.getByText(/belum diteruskan otomatis/i)).toBeInTheDocument();
  });

  it("says when nothing needs following up", () => {
    render(<LaporanTerkirim {...props} tindakLanjut={[]} />);
    expect(screen.getByText("Tidak ada tindak lanjut.")).toBeInTheDocument();
    expect(screen.queryByText(/belum diteruskan otomatis/i)).not.toBeInTheDocument();
  });

  it("links back to the schedule day and to the lansia profile", () => {
    render(<LaporanTerkirim {...props} tindakLanjut={[]} />);
    expect(screen.getByRole("link", { name: "Kembali ke Jadwal" })).toHaveAttribute(
      "href",
      "/kunjungan/jadwal?tanggal=2026-11-18",
    );
    expect(screen.getByRole("link", { name: "Lihat Profil Lansia" })).toHaveAttribute(
      "href",
      `/database/lansia/${props.lansiaId}`,
    );
  });
});
