import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LansiaAvatar } from "./lansia-avatar";

describe("LansiaAvatar (Revisi 1 §3.1: square, photo or initials)", () => {
  it("shows the photo as a square, cropped to fill, decorative by default", () => {
    const { container } = render(
      <LansiaAvatar nama="Siti Aminah" prioritas="P1" fotoUrl="https://x/thumb" size="md" />,
    );
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("src", "https://x/thumb");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveClass("size-14", "rounded-xl", "object-cover");
    expect(screen.queryByText("SA")).not.toBeInTheDocument();
  });

  it("names the photo where the name is not written next to it", () => {
    render(<LansiaAvatar nama="Siti Aminah" prioritas="P1" fotoUrl="https://x/foto" size="lg" alt="Foto Siti Aminah" />);
    expect(screen.getByRole("img", { name: "Foto Siti Aminah" })).toHaveClass("size-20", "rounded-2xl");
  });

  it.each([
    ["sm", "size-12", "rounded-xl"],
    ["md", "size-14", "rounded-xl"],
    ["lg", "size-20", "rounded-2xl"],
  ] as const)("shows initials in the priority colour without a photo (%s)", (size, sizeClass, radius) => {
    render(<LansiaAvatar nama="Siti Aminah" prioritas="P1" fotoUrl={null} size={size} />);
    const initials = screen.getByText("SA");
    expect(initials).toHaveAttribute("aria-hidden", "true");
    expect(initials).toHaveClass(sizeClass, radius, "bg-p1-bg", "text-p1");
    expect(initials.className).not.toContain("rounded-full");
  });

  it("is grey for a lansia not yet assessed (Revisi 1 §5.5)", () => {
    render(<LansiaAvatar nama="Budi" prioritas={null} fotoUrl={null} size="md" />);
    expect(screen.getByText("BU")).toHaveClass("bg-input", "text-text-2");
  });
});
