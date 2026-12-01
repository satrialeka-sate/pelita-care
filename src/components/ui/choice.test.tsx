import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CheckboxCard } from "./checkbox-card";
import { Chip } from "./chip";
import { OptionCard } from "./option-card";

describe("Chip", () => {
  it("renders unselected without a check icon", () => {
    render(<Chip selected={false}>Pilihan</Chip>);
    const chip = screen.getByRole("button", { name: "Pilihan" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    expect(chip).toHaveAttribute("type", "button");
    expect(chip.className).toContain("border-border");
    expect(screen.queryByTestId("chip-check")).not.toBeInTheDocument();
  });

  it("renders selected in blue with a check icon", () => {
    render(<Chip selected>Pilihan</Chip>);
    const chip = screen.getByRole("button", { name: "Pilihan" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip.className).toContain("bg-primary");
    expect(screen.getByTestId("chip-check")).toBeInTheDocument();
  });

  it("calls onClick when tapped", async () => {
    const onClick = vi.fn();
    render(
      <Chip selected={false} onClick={onClick}>
        P1
      </Chip>,
    );
    await userEvent.click(screen.getByRole("button", { name: "P1" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is at least 48px tall for touch", () => {
    render(<Chip selected={false}>RT 01</Chip>);
    expect(screen.getByRole("button").className).toContain("min-h-12");
  });
});

describe("OptionCard", () => {
  const renderCard = (checked: boolean, onChange = vi.fn()) =>
    render(
      <OptionCard
        name="kondisi"
        value="baik"
        title="Baik"
        description="Sehat dan tenang."
        checked={checked}
        onChange={onChange}
      />,
    );

  it("shows title and description as an unchecked radio", () => {
    renderCard(false);
    const radio = screen.getByRole("radio", { name: /Baik/ });
    expect(radio).not.toBeChecked();
    expect(screen.getByText("Sehat dan tenang.")).toBeInTheDocument();
  });

  it("highlights the card when checked", () => {
    renderCard(true);
    expect(screen.getByRole("radio")).toBeChecked();
    expect(screen.getByTestId("option-card").className).toContain("bg-primary-soft");
  });

  it("reports the value when chosen", async () => {
    const onChange = vi.fn();
    renderCard(false, onChange);
    await userEvent.click(screen.getByText("Baik"));
    expect(onChange).toHaveBeenCalledWith("baik");
  });

  it("renders without a description (corner case)", () => {
    render(
      <OptionCard name="x" value="a" title="Darurat" checked={false} onChange={vi.fn()} />,
    );
    expect(screen.getByRole("radio", { name: "Darurat" })).toBeInTheDocument();
  });
});

describe("CheckboxCard", () => {
  it("toggles on click and reports the new state", async () => {
    const onChange = vi.fn();
    render(<CheckboxCard label="Pilihan centang" checked={false} onChange={onChange} />);
    await userEvent.click(screen.getByText("Pilihan centang"));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("reports false when unchecking", async () => {
    const onChange = vi.fn();
    render(<CheckboxCard label="Pilihan centang" checked onChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Pilihan centang" });
    expect(box).toBeChecked();
    await userEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("uses the blue border when checked", () => {
    render(<CheckboxCard label="A" checked onChange={vi.fn()} />);
    expect(screen.getByTestId("checkbox-card").className).toContain("border-primary");
  });

  it("can be disabled", async () => {
    const onChange = vi.fn();
    render(<CheckboxCard label="A" checked={false} disabled onChange={onChange} />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(onChange).not.toHaveBeenCalled();
  });
});
