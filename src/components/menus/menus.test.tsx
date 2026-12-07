import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { MenuItem } from "@/components/ui/menu-list";
import { DATABASE_MENU, KUNJUNGAN_MENU, MAIN_MENU } from "./menus";

// Route table straight from PRD 5.1, 5.2 and 6.1.
const routes = (menu: readonly MenuItem[]) =>
  menu.map((m) => [m.title, m.underConstruction ? "modal" : m.href]);

describe("MAIN_MENU (Beranda, PRD 5.1)", () => {
  it("lists the 7 programs in order with their destinations", () => {
    expect(routes(MAIN_MENU)).toEqual([
      ["Database & Mapping Lansia", "/database"],
      ["Kunjungan Lansia", "/kunjungan"],
      ["Healthy Senior Program", "modal"],
      ["Berbagi", "modal"],
      ["Antar Lansia", "modal"],
      ["Keuangan", "modal"],
      ["Report", "modal"],
    ]);
  });

  it("uses the module artwork for menus 1-2 and colored tiles for 3-7", () => {
    const { container } = render(<>{MAIN_MENU.map((m) => m.icon)}</>);
    expect(container.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelectorAll("[data-tile]")).toHaveLength(5);
  });
});

describe("DATABASE_MENU (PRD 5.2)", () => {
  it("links the four Module 1 screens", () => {
    expect(routes(DATABASE_MENU)).toEqual([
      ["Profil Lansia", "/database/lansia"],
      ["Input & Update Data Lansia", "/database/lansia/baru"],
      ["Infografik Data Lansia", "/database/infografik"],
      ["Panduan Database", "/database/panduan"],
    ]);
  });
});

describe("KUNJUNGAN_MENU (PRD 6.1)", () => {
  it("links input, schedule and Infografik Kunjungan (Revisi 1 §7.1)", () => {
    expect(routes(KUNJUNGAN_MENU)).toEqual([
      ["Input Jadwal Kunjungan", "/kunjungan/baru"],
      ["Jadwal Kunjungan", "/kunjungan/jadwal"],
      ["Infografik Kunjungan", "/kunjungan/infografik"],
    ]);
  });
});

describe("module menu icons (Figma 1.2 / 2.0)", () => {
  it.each([
    ["DATABASE_MENU", DATABASE_MENU],
    ["KUNJUNGAN_MENU", KUNJUNGAN_MENU],
  ] as const)("%s uses blue outline icons, no tiles or artwork", (_, menu) => {
    const { container } = render(<>{menu.map((m) => m.icon)}</>);
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(menu.length);
    svgs.forEach((svg) => expect(svg).toHaveClass("text-primary"));
    expect(container.querySelectorAll("img, [data-tile]")).toHaveLength(0);
  });
});

describe("menu titles (corner case: PRD 'judul satu baris')", () => {
  it("are unique within each menu so React keys never collide", () => {
    for (const menu of [MAIN_MENU, DATABASE_MENU, KUNJUNGAN_MENU]) {
      const titles = menu.map((m) => m.title);
      expect(new Set(titles).size).toBe(titles.length);
    }
  });
});
