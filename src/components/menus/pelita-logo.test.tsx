import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PelitaLogo } from "./pelita-logo";

describe("PelitaLogo", () => {
  it("is a named image in full color by default", () => {
    render(<PelitaLogo width={190} />);
    const img = screen.getByRole("img", { name: "Logo Pelita – Hadir, Peduli, Melayani" });
    expect(img).not.toHaveClass("opacity-20");
    expect(img).toHaveAttribute("width", "190");
    expect(img).toHaveAttribute("height", "167"); // keeps the 320×281 ratio
  });

  it("is a decorative, faint watermark when asked (PRD 3: opacity ~0.15–0.2)", () => {
    const { container } = render(<PelitaLogo width={300} faint />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument(); // alt="" → presentation
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveClass("opacity-20");
  });
});
