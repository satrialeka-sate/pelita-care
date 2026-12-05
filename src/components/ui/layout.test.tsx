import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActionBar } from "./action-bar";
import { AppBar } from "./app-bar";
import { BadgePrioritas } from "./badge-prioritas";
import { LogoHeader } from "./logo-header";
import { TitlePill } from "./title-pill";

describe("BadgePrioritas", () => {
  it.each([
    ["P1", "P1 · Sangat Tinggi", "bg-p1-bg", "bg-p1-fill"],
    ["P2", "P2 · Tinggi", "bg-p2-bg", "bg-p2-fill"],
    ["P3", "P3 · Sedang", "bg-p3-bg", "bg-p3-fill"],
    ["P4", "P4 · Pantau Rutin", "bg-p4-bg", "bg-p4-fill"],
  ] as const)("renders %s with its color and dot", (p, text, bg, dot) => {
    render(<BadgePrioritas prioritas={p} />);
    const badge = screen.getByText(text).closest("span[data-prioritas]")!;
    expect(badge).toHaveAttribute("data-prioritas", p);
    expect(badge.className).toContain(bg);
    expect(screen.getByTestId("badge-dot").className).toContain(dot);
  });

  // Revisi 1 §5.5: a lansia without priority is "Belum dinilai", in grey.
  it("renders no priority as a grey 'Belum dinilai' badge", () => {
    render(<BadgePrioritas prioritas={null} />);
    const badge = screen.getByText("Belum dinilai").closest("span[data-prioritas]")!;
    expect(badge).toHaveAttribute("data-prioritas", "belum");
    expect(badge.className).toContain("bg-input");
    expect(screen.getByTestId("badge-dot").className).toContain("bg-muted");
  });
});

describe("AppBar", () => {
  it("shows the title as the page heading and a back link", () => {
    render(<AppBar title="Tambah Data Lansia" backHref="/database/lansia" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Tambah Data Lansia" }),
    ).toBeInTheDocument();
    const back = screen.getByRole("link", { name: "Kembali" });
    expect(back).toHaveAttribute("href", "/database/lansia");
    expect(back.className).toContain("size-11");
  });

  it("omits the back link when no backHref is given (corner case)", () => {
    render(<AppBar title="Jadwal Kunjungan" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("heading")).toHaveTextContent("Jadwal Kunjungan");
  });
});

describe("LogoHeader", () => {
  it("shows the RW 03 logo on the left and Al-Azhar on the right", () => {
    render(<LogoHeader />);
    const logos = screen.getAllByRole("img");
    expect(logos.map((l) => l.getAttribute("alt"))).toEqual([
      "Logo RW 03 Cempaka Putih Barat",
      "Logo Yayasan Masjid Al-Azhar",
    ]);
  });

  it("can show a back link before the logos (module menus)", () => {
    render(<LogoHeader backHref="/" />);
    expect(screen.getByRole("link", { name: "Kembali" })).toHaveAttribute("href", "/");
  });
});

describe("TitlePill", () => {
  it("renders an uppercase single-line yellow heading", () => {
    render(<TitlePill>Menu Utama</TitlePill>);
    const h = screen.getByRole("heading", { level: 1, name: "Menu Utama" });
    expect(h.className).toContain("bg-brand-yellow");
    expect(h.className).toContain("uppercase");
    expect(h.className).toContain("whitespace-nowrap");
  });

  it("shrinks the font to fit long titles on one line (no overflow)", () => {
    render(<TitlePill>Database &amp; Mapping Lansia</TitlePill>);
    const h = screen.getByRole("heading");
    // 25 characters -> font size scales with the container width
    expect(h.style.getPropertyValue("--title-em")).toBe("17");
    expect(h.className).toContain("text-[min(28px,calc((100cqw-40px)/var(--title-em)))]");
    expect(h.parentElement!.className).toContain("@container");
    // Size containment collapses a shrink-wrapped container to 0px width,
    // which made 100cqw = 0 inside a centered flex column (bug on /database).
    expect(h.parentElement!.className).toContain("w-full");
  });

  it("keeps the full 28px size for short titles (corner: 10 chars)", () => {
    render(<TitlePill>Menu Utama</TitlePill>);
    expect(screen.getByRole("heading").style.getPropertyValue("--title-em")).toBe("6.8");
  });
});

describe("ActionBar", () => {
  it("sticks its buttons to the bottom on a white bar", () => {
    render(
      <ActionBar>
        <button>Kembali</button>
        <button>Lanjut</button>
      </ActionBar>,
    );
    const bar = screen.getByTestId("action-bar");
    expect(bar.className).toContain("sticky");
    expect(bar.className).toContain("bg-surface");
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});
