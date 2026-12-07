import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { Button, buttonClasses } from "./button";

describe("Button", () => {
  it("renders a primary button of type=button by default", () => {
    render(<Button>Simpan</Button>);
    const btn = screen.getByRole("button", { name: "Simpan" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("bg-primary");
    expect(btn.className).toContain("shadow-primary");
  });

  it("calls onClick when pressed", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Lanjut</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not fire onClick when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Simpan
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("can be a submit button", () => {
    render(<Button type="submit">Kirim</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("merges a custom className", () => {
    render(<Button className="mt-4">Simpan</Button>);
    expect(screen.getByRole("button").className).toContain("mt-4");
  });
});

describe("buttonClasses", () => {
  it.each([
    ["primary", "bg-primary"],
    ["secondary", "border-border"],
    ["danger", "bg-danger"],
    ["ghost", "bg-transparent"],
    ["soft", "bg-primary-soft"],
  ] as const)("styles the %s variant", (variant, expected) => {
    expect(buttonClasses(variant)).toContain(expected);
  });

  it("always meets the 52px height and 14px radius of the design", () => {
    const cls = buttonClasses("ghost");
    expect(cls).toContain("min-h-[52px]");
    expect(cls).toContain("rounded-[14px]");
  });

  it("only adds the primary shadow to the primary variant", () => {
    expect(buttonClasses("secondary")).not.toContain("shadow-primary");
  });

  // Revisi 1 §4: textured call / visit buttons, 56 px, 16 px corners, bold 17 px.
  it.each(["call", "visit"] as const)("styles the textured %s variant", (variant) => {
    const cls = buttonClasses(variant);
    expect(cls).toContain(`btn-${variant}`);
    expect(cls).toContain("min-h-14");
    expect(cls).toContain("rounded-2xl");
    expect(cls).toContain("text-[17px]");
    expect(cls).toContain("active:scale-[0.98]");
    expect(cls).not.toContain("min-h-[52px]");
    expect(cls).not.toContain("disabled:opacity-50");
  });

  it("stretches to full width when asked", () => {
    expect(buttonClasses("primary", true)).toContain("w-full");
    expect(buttonClasses("primary")).not.toContain("w-full");
  });
});

// Revisi 1 §4: white text must reach 4.5:1 against the lightest gradient colour.
describe("textured button colours", () => {
  const css = readFileSync("src/app/globals.css", "utf-8");

  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrastWithWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

  it.each([
    ["call", "#d62f32", "#a61e22"],
    ["visit", "#4461f2", "#2e3fc4"],
  ])("%s keeps the PRD gradient and readable white text", (variant, from, to) => {
    expect(css).toContain(`--btn-${variant}-from: ${from};`);
    expect(css).toContain(`--btn-${variant}-to: ${to};`);
    expect(contrastWithWhite(from)).toBeGreaterThanOrEqual(4.5);
    expect(contrastWithWhite(to)).toBeGreaterThan(contrastWithWhite(from));
  });
});
