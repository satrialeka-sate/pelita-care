import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

  it("stretches to full width when asked", () => {
    expect(buttonClasses("primary", true)).toContain("w-full");
    expect(buttonClasses("primary")).not.toContain("w-full");
  });
});
