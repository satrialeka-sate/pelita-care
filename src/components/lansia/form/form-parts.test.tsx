import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Info, Phone } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Callout } from "@/components/ui/callout";
import { ChipGroup, MultiChipGroup, OptionGroup } from "./choice-groups";
import { FormCard } from "./form-card";
import { FormProgress } from "./form-progress";

const OPTIONS = [
  { value: "a", label: "Satu", description: "Pertama" },
  { value: "b", label: "Dua", description: "Kedua" },
];

describe("FormProgress (PRD 5.5: 8 segments, no 'Langkah x dari 8' text)", () => {
  it("fills the segments up to the current step", () => {
    render(<FormProgress step={3} total={8} />);
    const bar = screen.getByRole("progressbar", { name: "Progres pengisian" });
    expect(bar).toHaveAttribute("aria-valuenow", "3");
    expect(bar).toHaveAttribute("aria-valuemax", "8");
    const segments = screen.getAllByTestId("progress-segment");
    expect(segments).toHaveLength(8);
    expect(segments.filter((s) => s.className.includes("bg-primary"))).toHaveLength(3);
    expect(bar).toHaveTextContent("");
  });
});

describe("Callout", () => {
  it.each([
    ["info", "bg-primary-soft"],
    ["warning", "bg-p3-bg"],
    ["danger", "bg-p1-bg"],
  ] as const)("%s tone", (tone, cls) => {
    render(
      <Callout tone={tone} icon={Info} title="Judul">
        Isi
      </Callout>,
    );
    const note = screen.getByRole("note");
    expect(note.className).toContain(cls);
    expect(note).toHaveTextContent("JudulIsi");
  });

  it("works without a title", () => {
    render(
      <Callout tone="info" icon={Info}>
        Hanya isi
      </Callout>,
    );
    expect(screen.getByRole("note")).toHaveTextContent("Hanya isi");
  });
});

describe("FormCard", () => {
  it("renders a header with icon, title and subtitle when given", () => {
    render(
      <FormCard icon={Phone} title="Kontak Darurat 1" subtitle="Wajib diisi">
        <p>isi</p>
      </FormCard>,
    );
    expect(screen.getByRole("group", { name: "Kontak Darurat 1" })).toHaveTextContent("Wajib diisi");
    expect(screen.getByRole("heading", { level: 2, name: "Kontak Darurat 1" })).toBeInTheDocument();
  });

  it("is a plain card without a header", () => {
    const { container } = render(
      <FormCard>
        <p>isi</p>
      </FormCard>,
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain("rounded-3xl");
  });
});

describe("ChipGroup (single choice)", () => {
  it("marks the chosen chip and reports a new choice", async () => {
    const onChange = vi.fn();
    render(<ChipGroup label="Status *" options={OPTIONS} value="a" onChange={onChange} />);
    expect(screen.getByRole("group", { name: "Status *" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Satu" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Dua" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("clears an optional choice when the chosen chip is tapped again", async () => {
    const onChange = vi.fn();
    render(<ChipGroup label="Risiko" options={OPTIONS} value="a" onChange={onChange} clearable />);
    await userEvent.click(screen.getByRole("button", { name: "Satu" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("keeps a required choice when tapped again", async () => {
    const onChange = vi.fn();
    render(<ChipGroup label="Status" options={OPTIONS} value="a" onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Satu" }));
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("shows the error under the group", () => {
    render(<ChipGroup label="Status" options={OPTIONS} value="" onChange={vi.fn()} error="Pilih status" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih status");
    expect(screen.getByRole("group", { name: "Status" })).toHaveAccessibleDescription("Pilih status");
  });
});

describe("MultiChipGroup", () => {
  it("adds and removes values", async () => {
    const onChange = vi.fn();
    render(<MultiChipGroup label="Alat Bantu" options={OPTIONS} value={["a"]} onChange={onChange} error="Salah" />);
    await userEvent.click(screen.getByRole("button", { name: "Dua" }));
    expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
    await userEvent.click(screen.getByRole("button", { name: "Satu" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByRole("alert")).toHaveTextContent("Salah");
  });
});

describe("OptionGroup (radio cards)", () => {
  it("shows title + description and reports the choice", async () => {
    const onChange = vi.fn();
    render(<OptionGroup label="Tingkat Kondisi *" name="tk" options={OPTIONS} value="" onChange={onChange} />);
    const group = screen.getByRole("radiogroup", { name: "Tingkat Kondisi *" });
    expect(group).toHaveTextContent("Pertama");
    await userEvent.click(screen.getByRole("radio", { name: /Dua/ }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("shows the error", () => {
    render(<OptionGroup label="X" name="x" options={OPTIONS} value="" onChange={vi.fn()} error="Pilih" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih");
  });
});
