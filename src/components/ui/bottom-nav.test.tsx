import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { activeTab, BottomNav, BottomNavView } from "./bottom-nav";

// Stub the Next.js router hook so the nav is tested in isolation.
const pathname = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

describe("activeTab", () => {
  it.each([
    ["/", "beranda"],
    // Module 1 screens keep the Lansia tab lit (Figma 1.2 Database & Mapping)
    ["/database", "lansia"],
    ["/database/infografik", "lansia"],
    ["/database/lansia", "lansia"],
    ["/database/lansia/abc-123", "lansia"],
    ["/database/panduan", "panduan"],
    ["/kunjungan", "kunjungan"],
    ["/kunjungan/jadwal", "kunjungan"],
  ])("maps %s to %s", (path, tab) => {
    expect(activeTab(path)).toBe(tab);
  });

  it("does not treat look-alike prefixes as a match (corner case)", () => {
    expect(activeTab("/kunjungan-lama")).toBe("beranda");
    expect(activeTab("/databases")).toBe("beranda");
    expect(activeTab("/database/panduanku")).toBe("lansia");
  });
});

describe("BottomNav", () => {
  beforeEach(() => {
    pathname.current = "/";
  });

  it("renders the four tabs with their routes", () => {
    render(<BottomNav />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Beranda", "/"],
      ["Lansia", "/database/lansia"],
      ["Kunjungan", "/kunjungan"],
      ["Panduan", "/database/panduan"],
    ]);
  });

  it("marks only the current tab as active", () => {
    pathname.current = "/kunjungan/jadwal";
    render(<BottomNav />);
    const active = screen.getByRole("link", { current: "page" });
    expect(active).toHaveTextContent("Kunjungan");
    expect(active.className).toContain("bg-primary-soft");
    expect(screen.getByRole("link", { name: "Beranda" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("gives every tab a touch area of at least 48px", () => {
    render(<BottomNav />);
    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-14");
    }
  });
});

describe("BottomNavView (Suspense fallback while the path is unknown)", () => {
  it("renders the same four tabs with none marked active", () => {
    render(<BottomNavView current={null} />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("link", { current: "page" })).not.toBeInTheDocument();
  });

  it("marks the tab it is given", () => {
    render(<BottomNavView current="lansia" />);
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("Lansia");
  });
});
