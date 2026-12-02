import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MenuList, type MenuItem } from "./menu-list";

const Icon = () => <svg data-testid="menu-icon" />;

const items: MenuItem[] = [
  { title: "Database & Mapping Lansia", icon: <Icon />, href: "/database" },
  { title: "Kunjungan Lansia", icon: <Icon />, href: "/kunjungan" },
  { title: "Healthy Senior Program", icon: <Icon />, underConstruction: true },
];

describe("MenuList", () => {
  it("numbers the items in order, starting from 1", () => {
    render(<MenuList items={items} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((r) => r.textContent)).toEqual([
      "1. Database & Mapping Lansia",
      "2. Kunjungan Lansia",
      "3. Healthy Senior Program",
    ]);
  });

  it("renders link items as links to their route", () => {
    render(<MenuList items={items} />);
    expect(
      screen.getByRole("link", { name: "1. Database & Mapping Lansia" }),
    ).toHaveAttribute("href", "/database");
    expect(screen.getByRole("link", { name: "2. Kunjungan Lansia" })).toHaveAttribute(
      "href",
      "/kunjungan",
    );
  });

  it("renders unfinished items as buttons, not links", () => {
    render(<MenuList items={items} />);
    expect(
      screen.getByRole("button", { name: "3. Healthy Senior Program" }),
    ).toHaveAttribute("aria-haspopup", "dialog");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("opens the Under Construction modal from an unfinished item", async () => {
    render(<MenuList items={items} />);
    await userEvent.click(screen.getByRole("button", { name: "3. Healthy Senior Program" }));
    expect(screen.getByRole("dialog", { name: /under construction/i })).toBeInTheDocument();
  });

  it("hides decorative icons and the chevron from screen readers", () => {
    render(<MenuList items={items.slice(0, 1)} />);
    const row = screen.getByRole("listitem");
    const iconBox = within(row).getByTestId("menu-icon").parentElement!;
    expect(iconBox).toHaveAttribute("aria-hidden", "true");
    expect(within(row).getByTestId("menu-chevron")).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps titles on one line and rows at least 48px tall", () => {
    render(<MenuList items={items} />);
    for (const control of [...screen.getAllByRole("link"), screen.getByRole("button")]) {
      expect(control.className).toContain("min-h-12");
      expect(within(control).getByTestId("menu-title").className).toContain("truncate");
    }
  });

  it("has no card background (plain list, PRD 3)", () => {
    render(<MenuList items={items} />);
    expect(screen.getByRole("link", { name: /Database/ }).className).not.toMatch(
      /bg-surface|shadow/,
    );
  });

  // corner cases
  it("renders an empty list without crashing", () => {
    render(<MenuList items={[]} />);
    expect(screen.getByRole("list")).toBeEmptyDOMElement();
  });

  it("uses a larger title and icon for the main menu than for module menus", () => {
    const { rerender } = render(<MenuList items={items.slice(0, 1)} size="lg" />);
    // 18px (H3) so "1. Database & Mapping Lansia" fits on one line at 390px (Figma 1.1)
    expect(screen.getByTestId("menu-title").className).toContain("text-h3");
    expect(screen.getByTestId("menu-icon").parentElement!.className).toContain("size-10");
    rerender(<MenuList items={items.slice(0, 1)} />);
    expect(screen.getByTestId("menu-title").className).toContain("text-body-l");
    expect(screen.getByTestId("menu-title").className).toContain("font-bold");
    expect(screen.getByTestId("menu-icon").parentElement!.className).toContain("size-7");
  });
});
