import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { LamaKunjunganItem } from "@/lib/data/infografik";
import { InfografikKunjungan } from "./infografik-kunjungan";

const item = (n: number, hari: number | null, over: Partial<LamaKunjunganItem> = {}): LamaKunjunganItem => ({
  id: `b0000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`,
  nama_lengkap: `Lansia ${n}`,
  rt: "03",
  prioritas: "P2",
  hari,
  setuju_difoto: false,
  foto_url: null,
  ...over,
});

const SEED = [item(1, null), item(2, 41), item(3, 22), item(4, 9)];

describe("InfografikKunjungan (PRD Revisi 1 §7.6, card D)", () => {
  it("asks the everyday question and dates the data", () => {
    render(<InfografikKunjungan tanggal="2026-12-08" lansia={SEED} />);
    expect(screen.getByText("Data per 8 Des 2026")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Siapa yang perlu dikunjungi dulu?" })).toBeInTheDocument();
  });

  it("sums up the waits in three labelled pills", () => {
    render(<InfografikKunjungan tanggal="2026-12-08" lansia={SEED} />);
    const pills = within(screen.getByRole("list", { name: "Ringkasan lama tidak dikunjungi" })).getAllByRole("listitem");
    expect(pills.map((p) => p.textContent)).toEqual(["> 30 hari: 2", "15–30 hari: 1", "< 15 hari: 1"]);
    expect(pills[0]).toHaveClass("bg-p1-bg", "text-p1");
    expect(pills[1]).toHaveClass("bg-p3-bg", "text-p3");
    expect(pills[2]).toHaveClass("bg-success-bg", "text-success");
  });

  it("each row shows avatar, name, RT, priority and the wait with icon and colour, linking to the detail", () => {
    render(
      <InfografikKunjungan
        tanggal="2026-12-08"
        lansia={[...SEED, item(5, 3, { rt: null, prioritas: null, foto_url: "https://x/t.jpg", setuju_difoto: true })]}
      />,
    );
    const rows = screen.getAllByRole("link", { name: /^Lansia \d/ });
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveAttribute("href", "/database/lansia/b0000000-0000-4000-8000-000000000001");
    expect(rows[0]).toHaveTextContent("RT 03");
    expect(rows[0]).toHaveTextContent("P2");
    const wait = (row: HTMLElement) => row.querySelector<HTMLElement>("[data-lama]")!;
    expect(wait(rows[0])).toHaveTextContent("Belum pernah");
    expect(wait(rows[0])).toHaveAttribute("data-lama", "merah");
    expect(wait(rows[0])).toHaveClass("text-p1");
    expect(wait(rows[1])).toHaveTextContent("41 hari");
    expect(wait(rows[2])).toHaveTextContent("22 hari");
    expect(wait(rows[2])).toHaveClass("text-p3");
    expect(wait(rows[3])).toHaveTextContent("9 hari");
    expect(wait(rows[3])).toHaveClass("text-success");
    for (const row of rows) expect(wait(row).querySelector("svg")).toBeInTheDocument();
    expect(rows[4]).toHaveTextContent("Tanpa RT");
    expect(rows[4]).toHaveTextContent("Belum dinilai");
    expect(rows[4].querySelector("img")).toHaveAttribute("src", "https://x/t.jpg");
  });

  it("shows ten rows, then Lihat semua (n) opens the rest", async () => {
    const many = Array.from({ length: 12 }, (_, i) => item(i + 1, 40 - i));
    render(<InfografikKunjungan tanggal="2026-12-08" lansia={many} />);
    expect(screen.getAllByRole("link", { name: /^Lansia \d/ })).toHaveLength(10);
    await userEvent.click(screen.getByRole("button", { name: "Lihat semua (12)" }));
    expect(screen.getAllByRole("link", { name: /^Lansia \d/ })).toHaveLength(12);
    expect(screen.queryByRole("button", { name: /Lihat semua/ })).not.toBeInTheDocument();
  });

  it("has no Lihat semua button with ten or fewer", () => {
    render(<InfografikKunjungan tanggal="2026-12-08" lansia={SEED} />);
    expect(screen.queryByRole("button", { name: /Lihat semua/ })).not.toBeInTheDocument();
  });

  it("shows an empty state without active lansia", () => {
    render(<InfografikKunjungan tanggal="2026-12-08" lansia={[]} />);
    expect(screen.getByText("Belum ada data lansia.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tambah Data Lansia" })).toHaveAttribute("href", "/database/lansia/baru");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("never uses text below 14 px", () => {
    const { container } = render(<InfografikKunjungan tanggal="2026-12-08" lansia={SEED} />);
    expect(container.innerHTML).not.toMatch(/text-caption|text-xs|text-\[1[0-3]px\]/);
  });
});
