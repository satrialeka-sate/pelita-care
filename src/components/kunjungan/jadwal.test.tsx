import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { JadwalItem } from "@/lib/data/kunjungan";
import { JadwalCard } from "./jadwal-card";
import { JadwalTabs } from "./jadwal-tabs";
import { WeekStrip } from "./week-strip";

const TODAY = "2026-11-18"; // Wednesday
const ID = "d0000000-0000-4000-8000-000000000001";

const item = (overrides: Partial<JadwalItem> = {}): JadwalItem => ({
  id: ID,
  tanggal: TODAY,
  jam: "09:00:00",
  jenis: "rutin",
  status: "terjadwal",
  lansia: {
    id: "b0000000-0000-4000-8000-000000000001",
    nama_lengkap: "Siti Aminah",
    rt: "05",
    prioritas: "P1",
    patokan_rumah: "sebelah Musholla Al-Ikhlas",
    telepon: "081200000001",
  },
  relawan: ["Endah", "Rilki"],
  ...overrides,
});

describe("WeekStrip (PRD 6.3, Figma 2.2)", () => {
  it("shows the month and Monday-Sunday, the chosen day marked and dots on visit days", () => {
    render(<WeekStrip query={{ tanggal: TODAY, tab: "hari" }} adaKunjungan={["2026-11-16", "2026-11-18"]} />);
    expect(screen.getByRole("heading", { name: "November 2026" })).toBeInTheDocument();
    const days = within(screen.getByRole("list", { name: "Pilih hari" })).getAllByRole("link");
    expect(days.map((d) => d.textContent)).toEqual(["Sen16", "Sel17", "Rab18", "Kam19", "Jum20", "Sab21", "Min22"]);
    expect(days[2]).toHaveAttribute("aria-current", "date");
    expect(days[0]).not.toHaveAttribute("aria-current");
    expect(days[0]).toHaveAccessibleName("Sen, 16 Nov, ada kunjungan");
    expect(days[1]).toHaveAccessibleName("Sel, 17 Nov");
    expect(days[3]).toHaveAttribute("href", "/kunjungan/jadwal?tanggal=2026-11-19");
  });

  it("moves a week back or forward keeping the tab", () => {
    render(<WeekStrip query={{ tanggal: TODAY, tab: "selesai" }} adaKunjungan={[]} />);
    expect(screen.getByRole("link", { name: "Minggu sebelumnya" })).toHaveAttribute(
      "href",
      "/kunjungan/jadwal?tanggal=2026-11-11&tab=selesai",
    );
    expect(screen.getByRole("link", { name: "Minggu berikutnya" })).toHaveAttribute(
      "href",
      "/kunjungan/jadwal?tanggal=2026-11-25&tab=selesai",
    );
  });
});

describe("JadwalTabs", () => {
  it("shows Hari ini and Terlambat with counts, the current tab marked, and keeps the date", () => {
    render(<JadwalTabs query={{ tanggal: TODAY, tab: "hari" }} today={TODAY} counts={{ hari: 3, terlambat: 2 }} />);
    const tabs = screen.getAllByRole("link");
    expect(tabs.map((t) => t.textContent)).toEqual(["Hari ini (3)", "Akan datang", "Selesai", "Terlambat (2)"]);
    expect(tabs[0]).toHaveAttribute("aria-current", "page");
    expect(tabs[1]).toHaveAttribute("href", `/kunjungan/jadwal?tanggal=${TODAY}&tab=akan_datang`);
    expect(tabs[3]).toHaveAttribute("href", `/kunjungan/jadwal?tanggal=${TODAY}&tab=terlambat`);
  });

  it("names the day tab by its date when another day is chosen", () => {
    render(<JadwalTabs query={{ tanggal: "2026-11-19", tab: "terlambat" }} today={TODAY} counts={{ hari: 0, terlambat: 1 }} />);
    expect(screen.getByRole("link", { name: "Kam, 19 Nov (0)" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Terlambat (1)" })).toHaveAttribute("aria-current", "page");
  });
});

describe("JadwalCard", () => {
  it("shows time, lansia, status, priority, type, landmark and volunteers", () => {
    render(<JadwalCard item={item()} today={TODAY} />);
    const card = screen.getByRole("article");
    expect(within(card).getByText("09.00")).toBeInTheDocument();
    expect(within(card).getByText("WIB")).toBeInTheDocument();
    expect(within(card).getByRole("heading", { name: "Siti Aminah" })).toBeInTheDocument();
    expect(within(card).getByText("BELUM")).toBeInTheDocument();
    expect(within(card).getByText("P1 · Sangat Tinggi")).toBeInTheDocument();
    expect(within(card).getByText("Kunjungan rutin")).toBeInTheDocument();
    expect(within(card).getByText("RT 05 · sebelah Musholla Al-Ikhlas")).toBeInTheDocument();
    expect(within(card).getByText("Relawan: Endah & Rilki")).toBeInTheDocument();
    expect(within(card).queryByText("Rab, 18 Nov")).not.toBeInTheDocument();
  });

  it("offers Telepon (emergency contact 1) and Isi Laporan while not done", () => {
    render(<JadwalCard item={item()} today={TODAY} />);
    expect(screen.getByRole("link", { name: "Telepon" })).toHaveAttribute("href", "tel:081200000001");
    expect(screen.getByRole("link", { name: "Isi Laporan" })).toHaveAttribute("href", `/kunjungan/${ID}/laporan`);
    expect(screen.queryByRole("link", { name: "Lihat Laporan" })).not.toBeInTheDocument();
  });

  // Revisi 1 §5.6: Telepon stays in place but is disabled without a contact.
  it("disables Telepon without a contact and hides the landmark when empty", () => {
    render(
      <JadwalCard
        item={item({ relawan: ["Endah"], lansia: { ...item().lansia, telepon: null, patokan_rumah: null } })}
        today={TODAY}
      />,
    );
    expect(screen.queryByRole("link", { name: "Telepon" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Telepon" })).toBeDisabled();
    expect(screen.getByText("RT 05")).toBeInTheDocument();
    expect(screen.getByText("Relawan: Endah")).toBeInTheDocument();
  });

  it("shows 'Belum dinilai' and 'RT –' for an incomplete lansia", () => {
    render(<JadwalCard item={item({ lansia: { ...item().lansia, prioritas: null, rt: null, patokan_rumah: null } })} today={TODAY} />);
    expect(screen.getByText("Belum dinilai")).toBeInTheDocument();
    expect(screen.getByText("RT –")).toBeInTheDocument();
  });

  it("finished visits show SELESAI and Lihat Laporan only", () => {
    render(<JadwalCard item={item({ status: "selesai" })} today={TODAY} />);
    expect(screen.getByText("SELESAI")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat Laporan" })).toHaveAttribute("href", `/kunjungan/${ID}/laporan`);
    expect(screen.queryByRole("link", { name: "Telepon" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Isi Laporan" })).not.toBeInTheDocument();
  });

  it("marks a past visit that is still scheduled as TERLAMBAT and can show its date", () => {
    render(<JadwalCard item={item({ tanggal: "2026-11-15", jenis: "antar_berobat" })} today={TODAY} showTanggal />);
    expect(screen.getByText("TERLAMBAT")).toBeInTheDocument();
    expect(screen.getByText("Min, 15 Nov")).toBeInTheDocument();
    expect(screen.getByText("Antar berobat")).toBeInTheDocument();
  });

  it("shows an unknown visit type as stored", () => {
    render(<JadwalCard item={item({ jenis: "lainnya" })} today={TODAY} />);
    expect(screen.getByText("lainnya")).toBeInTheDocument();
  });
});
