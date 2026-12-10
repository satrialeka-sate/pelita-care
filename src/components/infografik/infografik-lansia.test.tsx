import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildKebutuhan, buildTitik } from "@/lib/infografik";
import { InfografikLansia, type InfografikLansiaProps } from "./infografik-lansia";

const props = (over: Partial<InfografikLansiaProps> = {}): InfografikLansiaProps => ({
  tanggal: "2026-12-08",
  ringkasan: { total: 7, p1: 3, p2: 4, tinggal_sendiri: 2 },
  titik: buildTitik([
    { rt: "01", prioritas: "P1", jumlah: 1 },
    { rt: "01", prioritas: null, jumlah: 1 },
    { rt: "03", prioritas: "P4", jumlah: 2 },
  ]),
  kebutuhan: buildKebutuhan([
    { kebutuhan: "kesehatan", jumlah: 4 },
    { kebutuhan: "pangan", jumlah: 1 },
  ]),
  ...over,
});

describe("InfografikLansia (PRD Revisi 1 §7.2–7.5)", () => {
  it("dates the data in Jakarta time", () => {
    render(<InfografikLansia {...props()} />);
    expect(screen.getByText("Data per 8 Des 2026")).toBeInTheDocument();
  });

  it("card A: total links to the list, attention in red with P1 and P2, living alone", () => {
    render(<InfografikLansia {...props()} />);
    const a = screen.getByRole("region", { name: "Berapa lansia yang kita layani?" });
    const total = within(a).getByRole("link", { name: /Total lansia/ });
    expect(total).toHaveAttribute("href", "/database/lansia");
    expect(within(total).getByText("7")).toHaveClass("text-[40px]", "font-bold");
    const perhatian = within(a).getByText("Perlu perhatian").parentElement!;
    expect(within(perhatian).getByText("7")).toHaveClass("text-p1");
    expect(perhatian).toHaveTextContent("P1: 3 · P2: 4");
    expect(within(a).getByText("Tinggal sendiri").parentElement).toHaveTextContent("2");
  });

  it("card B: one row per RT with a square per lansia, labelled, linking to the filtered list", () => {
    render(<InfografikLansia {...props()} />);
    const b = screen.getByRole("region", { name: "Di RT mana lansia kita?" });
    const rows = within(b).getAllByRole("link");
    expect(rows).toHaveLength(10);
    const rt01 = within(b).getByRole("link", { name: "RT 01: 2 lansia" });
    expect(rt01).toHaveAttribute("href", "/database/lansia?rt=01");
    const squares = rt01.querySelectorAll("[data-titik]");
    expect([...squares].map((s) => s.getAttribute("data-titik"))).toEqual(["P1", "belum"]);
    expect(squares[0]).toHaveClass("size-3.5", "rounded-[3px]", "bg-p1-fill");
    expect(squares[1]).toHaveClass("bg-muted");
    expect(within(b).getByRole("link", { name: "RT 02: 0 lansia" }).querySelectorAll("[data-titik]")).toHaveLength(0);
    const legend = within(b).getByRole("list", { name: "Keterangan warna" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "P1 Sangat Tinggi",
      "P2 Tinggi",
      "P3 Sedang",
      "P4 Pantau Rutin",
      "Belum dinilai",
    ]);
    expect(within(b).queryByText(/belum ada RT/)).not.toBeInTheDocument();
  });

  it("card B notes lansia without an RT", () => {
    render(<InfografikLansia {...props({ titik: buildTitik([{ rt: null, prioritas: "P2", jumlah: 3 }]) })} />);
    expect(screen.getByText("3 lansia belum ada RT")).toBeInTheDocument();
  });

  it("card C: six needs with one-colour bars relative to the largest", () => {
    render(<InfografikLansia {...props()} />);
    const c = screen.getByRole("region", { name: "Apa yang paling dibutuhkan?" });
    const items = within(c).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(items[0]).toHaveTextContent("Kesehatan/obat4");
    expect(items[1]).toHaveTextContent("Pangan1");
    const bars = c.querySelectorAll<HTMLElement>("[data-batang]");
    expect(bars[0].style.width).toBe("100%");
    expect(bars[1].style.width).toBe("25%");
    expect(bars[0]).toHaveClass("bg-primary");
    expect(items[0].querySelector("svg")).toBeInTheDocument();
    expect(within(c).getByText("Satu lansia bisa punya lebih dari satu kebutuhan.")).toBeInTheDocument();
  });

  it("shows an empty state without active lansia", () => {
    render(<InfografikLansia {...props({ ringkasan: { total: 0, p1: 0, p2: 0, tinggal_sendiri: 0 } })} />);
    expect(screen.getByText("Belum ada data lansia.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tambah Data Lansia" })).toHaveAttribute("href", "/database/lansia/baru");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("never uses text below 14 px", () => {
    const { container } = render(<InfografikLansia {...props()} />);
    expect(container.innerHTML).not.toMatch(/text-caption|text-xs|text-\[1[0-3]px\]/);
  });
});
