import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { lansiaDetail } from "@/test/fixtures";
import { DetailSectionCard } from "./detail-section-card";
import { KelengkapanCard } from "./kelengkapan-card";
import { NoteCard } from "./note-card";
import { PriorityCard } from "./priority-card";
import { ProfileCard } from "./profile-card";

describe("DetailSectionCard", () => {
  const section = {
    id: "kontak" as const,
    title: "Kontak Darurat",
    subtitle: "Belum semua diverifikasi",
    rows: [
      { label: "Kontak 1", value: "Agus" },
      { label: "No. HP kontak 1", value: "0800 •••• 0001", locked: true as const, verified: true },
      { label: "No. HP kontak 2", value: "0800 •••• 0002", locked: true as const, verified: false },
      { label: "Tingkat Kondisi", value: "Berat", tone: "danger" as const },
    ],
  };

  it("renders a titled group with a label-value list", () => {
    render(<DetailSectionCard section={section} />);
    const region = screen.getByRole("region", { name: "Kontak Darurat" });
    expect(within(region).getByText("Belum semua diverifikasi")).toBeInTheDocument();
    const terms = within(region).getAllByRole("term").map((t) => t.textContent);
    expect(terms).toEqual(["Kontak 1", "No. HP kontak 1", "No. HP kontak 2", "Tingkat Kondisi"]);
  });

  // Figma 1.5: a verified phone shows the green check in place of the lock.
  it("marks masked values with a lock, or a check when the phone is verified", () => {
    render(<DetailSectionCard section={section} />);
    expect(screen.getAllByLabelText("Disamarkan")).toHaveLength(1);
    expect(screen.getAllByLabelText("Terverifikasi")).toHaveLength(1);
  });

  it("shows empty values in grey", () => {
    render(<DetailSectionCard section={{ ...section, rows: [{ label: "NIK", value: "Belum diisi", tone: "muted" }] }} />);
    expect(screen.getByText("Belum diisi").className).toContain("text-text-2");
  });

  it("shows danger values in red", () => {
    render(<DetailSectionCard section={section} />);
    expect(screen.getByText("Berat").className).toContain("text-danger");
  });

  it("puts a lock on the heading of a restricted group", () => {
    render(<DetailSectionCard section={{ ...section, id: "ekonomi", title: "Ekonomi & Bantuan", locked: true }} />);
    const region = screen.getByRole("region", { name: "Ekonomi & Bantuan" });
    expect(within(region).getByLabelText("Data sensitif")).toBeInTheDocument();
  });
});

describe("ProfileCard", () => {
  // #118 (client mockup, "like a KTP photo"): the photo sits left of the name.
  it("puts the photo left of the name, priority and status", () => {
    render(<ProfileCard lansia={lansiaDetail()} hero={<div data-testid="hero" />} />);
    const card = screen.getByRole("region", { name: "Profil" });
    const row = card.firstElementChild!;
    expect(row.firstElementChild).toBe(screen.getByTestId("hero"));
    expect(row).toHaveClass("flex", "items-start", "gap-4");
    expect(row).toContainElement(screen.getByRole("heading", { level: 2, name: "Siti Aminah" }));
    expect(row).toContainElement(screen.getByText("P1 · Sangat Tinggi"));
  });

  it("shows identity, priority, status, kode and date, and the three tiles", () => {
    render(<ProfileCard lansia={lansiaDetail()} />);
    expect(screen.getByRole("heading", { level: 2, name: "Siti Aminah" })).toBeInTheDocument();
    expect(screen.getByText("Panggilan: Mbah Siti")).toBeInTheDocument();
    expect(screen.getByText("P1 · Sangat Tinggi")).toBeInTheDocument();
    expect(screen.getByText("Aktif")).toBeInTheDocument();
    expect(screen.getByText("PC-RW03-0001 · didata 3 Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("81 th").nextSibling).toHaveTextContent("Usia");
    expect(screen.getByText("Perempuan")).toBeInTheDocument();
    expect(screen.getByText("01/03")).toBeInTheDocument();
  });

  // Revisi 1 §4: "Telepon" and "Kunjungi" side by side, textured.
  it("calls emergency contact 1 and links scheduling with the lansia preselected", () => {
    render(<ProfileCard lansia={lansiaDetail()} />);
    const telepon = screen.getByRole("link", { name: "Telepon kontak darurat Agus Setiawan" });
    expect(telepon).toHaveAttribute("href", "tel:080022220001");
    expect(telepon).toHaveTextContent(/^Telepon$/);
    expect(telepon.className).toContain("btn-call");
    const kunjungi = screen.getByRole("link", { name: "Jadwalkan kunjungan untuk Siti Aminah" });
    expect(kunjungi).toHaveAttribute("href", "/kunjungan/baru?lansia=b0000000-0000-4000-8000-000000000001");
    expect(kunjungi).toHaveTextContent(/^Kunjungi$/);
    expect(kunjungi.className).toContain("btn-visit");
    expect(telepon.parentElement).toHaveClass("grid", "grid-cols-2", "gap-3");
    expect(telepon.parentElement).toBe(kunjungi.parentElement);
    expect(telepon.querySelector("svg")).toBeInTheDocument();
    expect(kunjungi.querySelector("svg")).toBeInTheDocument();
    expect(screen.queryByText("Kontak darurat belum diisi")).not.toBeInTheDocument();
  });

  // corner case: no contact saved -> no dead tel: link
  it("disables the call button when there is no emergency contact", () => {
    render(<ProfileCard lansia={lansiaDetail({ kontak: [] })} />);
    expect(screen.queryByRole("link", { name: /Telepon/ })).not.toBeInTheDocument();
    const telepon = screen.getByRole("button", { name: "Telepon" });
    expect(telepon).toBeDisabled();
    expect(telepon.className).toContain("btn-call");
    expect(screen.getByText("Kontak darurat belum diisi")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Jadwalkan kunjungan/ })).toBeInTheDocument();
  });

  it("calls contact 1 even if contacts arrive out of order", () => {
    const base = lansiaDetail();
    render(<ProfileCard lansia={{ ...base, kontak: [...base.kontak].reverse() }} />);
    expect(screen.getByRole("link", { name: /^Telepon kontak darurat/ })).toHaveAttribute("href", "tel:080022220001");
  });

  it("omits the nickname line when there is none and shows non-active status", () => {
    render(<ProfileCard lansia={lansiaDetail({ nama_panggilan: null, status: "pindah", usia: null })} />);
    expect(screen.queryByText(/Panggilan:/)).not.toBeInTheDocument();
    expect(screen.getByText("Pindah")).toBeInTheDocument();
    expect(screen.getByText("—").nextSibling).toHaveTextContent("Usia");
  });

  // Revisi 1 §5.5
  it("shows dashes and 'Belum dinilai' for empty gender, RT and priority", () => {
    render(<ProfileCard lansia={lansiaDetail({ usia: null, jenis_kelamin: null, rt: null, prioritas: null })} />);
    expect(screen.getByText("Jenis kelamin").previousSibling).toHaveTextContent("—");
    expect(screen.getByText("–/03")).toBeInTheDocument();
    expect(screen.getByText("Belum dinilai")).toBeInTheDocument();
  });
});

describe("PriorityCard", () => {
  it("shows priority, reason, PIC and last visit", () => {
    render(<PriorityCard lansia={lansiaDetail()} />);
    const region = screen.getByRole("region", { name: "Prioritas Pelayanan" });
    expect(within(region).getByText("Tinggal sendiri, terbaring, kondisi berat")).toBeInTheDocument();
    expect(within(region).getByText("Rina Kartika")).toBeInTheDocument();
    expect(within(region).getByText("12 Nov 2026")).toBeInTheDocument();
  });

  it("has a pink background only for P1 (PRD 5.4)", () => {
    const { rerender } = render(<PriorityCard lansia={lansiaDetail()} />);
    expect(screen.getByRole("region").className).toContain("bg-p1-bg");
    rerender(<PriorityCard lansia={lansiaDetail({ prioritas: "P3" })} />);
    expect(screen.getByRole("region").className).not.toContain("bg-p1-bg");
  });

  it("reads 'Belum dinilai' and 'Belum diisi' without priority and reason", () => {
    render(<PriorityCard lansia={lansiaDetail({ prioritas: null, alasan_prioritas: null })} />);
    expect(screen.getByText("Belum dinilai")).toBeInTheDocument();
    expect(screen.getByText("Belum diisi").className).toContain("text-text-2");
  });

  it("shows dashes when no PIC or visit yet", () => {
    render(<PriorityCard lansia={lansiaDetail({ picNama: null, tanggal_kunjungan_terakhir: null })} />);
    expect(screen.getAllByText("—")).toHaveLength(2);
  });
});

describe("NoteCard (Catatan Terbatas)", () => {
  it("shows the restricted note with a lock", () => {
    render(<NoteCard note="Anak tinggal di luar kota" />);
    const region = screen.getByRole("region", { name: "Catatan Terbatas" });
    expect(within(region).getByText("Anak tinggal di luar kota")).toBeInTheDocument();
    expect(within(region).getByLabelText("Data sensitif")).toBeInTheDocument();
  });

  it("says when there is no note", () => {
    render(<NoteCard note={null} />);
    expect(screen.getByText("Tidak ada catatan")).toBeInTheDocument();
  });
});

describe("KelengkapanCard", () => {
  const ID = "b0000000-0000-4000-8000-000000000001";
  const ubah = (langkah: number) => `/database/lansia/${ID}/ubah?langkah=${langkah}`;

  it("renders nothing for complete data with consent recorded", () => {
    const { container } = render(<KelengkapanCard lansia={lansiaDetail({ setuju_didata: true })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists the empty fields with links to their step and a Lengkapi Data button", () => {
    render(
      <KelengkapanCard
        lansia={lansiaDetail({ setuju_didata: true, alamat: null, rt: null, prioritas: null, alasan_prioritas: null, kontak: [] })}
      />,
    );
    const box = screen.getByRole("region", { name: "Data belum lengkap · 5 isian kosong" });
    expect(box.className).toContain("bg-p3-bg");
    const items = within(box).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual(["Alamat lengkap", "RT", "Kontak darurat 1", "Prioritas", "Alasan prioritas"]);
    expect(within(box).getByRole("link", { name: "Kontak darurat 1" })).toHaveAttribute("href", ubah(3));
    expect(within(box).getByRole("link", { name: "Lengkapi Data" })).toHaveAttribute("href", ubah(2));
    expect(within(box).queryByText(/Persetujuan didata/)).not.toBeInTheDocument();
  });

  it("notes missing consent inside the same box, not counted as an empty field", () => {
    render(<KelengkapanCard lansia={lansiaDetail({ setuju_didata: false, rt: null })} />);
    const box = screen.getByRole("region", { name: "Data belum lengkap · 1 isian kosong" });
    expect(within(box).getByRole("link", { name: "Persetujuan didata belum dicatat" })).toHaveAttribute("href", ubah(8));
  });

  it("shows the consent note on its own when the data is complete", () => {
    render(<KelengkapanCard lansia={lansiaDetail({ setuju_didata: false })} />);
    const box = screen.getByRole("region", { name: "Persetujuan didata belum dicatat" });
    expect(within(box).getByRole("link", { name: "Catat Persetujuan" })).toHaveAttribute("href", ubah(8));
    expect(within(box).queryByRole("list")).not.toBeInTheDocument();
  });
});
