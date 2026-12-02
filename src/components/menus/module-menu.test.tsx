import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModuleMenu } from "./module-menu";

const renderMenu = () =>
  render(
    <ModuleMenu
      title="Kunjungan Lansia"
      iconSrc="/brand/icon-kunjungan.png"
      iconAlt="Ikon Kunjungan Lansia"
      items={[{ title: "Jadwal Kunjungan", icon: <svg />, href: "/kunjungan/jadwal" }]}
    />,
  );

describe("ModuleMenu (PRD 5.2 / 6.1 layout)", () => {
  it("has a back link to Beranda before the logos", () => {
    renderMenu();
    expect(screen.getByRole("link", { name: "Kembali" })).toHaveAttribute("href", "/");
  });

  it("shows the module artwork and the title as the page heading", () => {
    renderMenu();
    expect(screen.getByRole("img", { name: "Ikon Kunjungan Lansia" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Kunjungan Lansia" })).toBeInTheDocument();
  });

  it("renders the numbered menu", () => {
    renderMenu();
    expect(screen.getByRole("link", { name: "1. Jadwal Kunjungan" })).toHaveAttribute(
      "href",
      "/kunjungan/jadwal",
    );
  });

  it("shows the full-color Pelita logo below the menu", () => {
    renderMenu();
    const logo = screen.getByRole("img", { name: "Logo Pelita – Hadir, Peduli, Melayani" });
    expect(logo).not.toHaveClass("opacity-20");
  });

  it("orders the screen: logos, artwork, title, menu, Pelita logo", () => {
    renderMenu();
    const order = screen
      .getAllByRole("img")
      .map((img) => img.getAttribute("alt"));
    expect(order).toEqual([
      "Logo RW 03 Cempaka Putih Barat",
      "Logo Yayasan Masjid Al-Azhar",
      "Ikon Kunjungan Lansia",
      "Logo Pelita – Hadir, Peduli, Melayani",
    ]);
  });
});
