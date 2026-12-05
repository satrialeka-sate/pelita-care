import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildSebaran } from "@/lib/sebaran";
import { PetaSebaran } from "./peta-sebaran";

const data = buildSebaran([
  { rt: "01", prioritas: "P2", jumlah: 2 },
  { rt: "01", prioritas: "P4", jumlah: 8 },
  { rt: "02", prioritas: "P1", jumlah: 1 },
  { rt: "02", prioritas: "P3", jumlah: 5 },
  { rt: "05", prioritas: "P1", jumlah: 4 },
]);

describe("PetaSebaran (PRD 5.7, Figma 1.9)", () => {
  it("warns that this is a temporary view", () => {
    render(<PetaSebaran data={data} />);
    expect(screen.getByRole("note")).toHaveTextContent("Tampilan sementara");
    expect(screen.getByRole("note")).toHaveTextContent("Infografik lengkap menyusul.");
  });

  it("titles the map and shows the P1–P4 legend", () => {
    render(<PetaSebaran data={data} />);
    expect(screen.getByRole("heading", { level: 2, name: "Peta Sebaran RW 03" })).toBeInTheDocument();
    const legend = screen.getByRole("list", { name: "Legenda prioritas" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "P1 · Sangat Tinggi",
      "P2 · Tinggi",
      "P3 · Sedang",
      "P4 · Pantau Rutin",
    ]);
  });

  it("links each RT card to the list filtered by that RT", () => {
    render(<PetaSebaran data={data} />);
    const cards = screen.getAllByRole("link");
    expect(cards).toHaveLength(8);
    expect(cards[0]).toHaveAttribute("href", "/database/lansia?rt=01");
    expect(cards[7]).toHaveAttribute("href", "/database/lansia?rt=08");
  });

  it("shows the total and the count per priority on each card", () => {
    render(<PetaSebaran data={data} />);
    const rt01 = screen.getByRole("link", { name: /RT 01/ });
    expect(rt01).toHaveTextContent("10 lansia");
    expect(within(rt01).getByLabelText("P2: 2")).toBeInTheDocument();
    expect(within(rt01).getByLabelText("P4: 8")).toBeInTheDocument();
  });

  it("draws a stacked bar sized by share, skipping empty priorities", () => {
    render(<PetaSebaran data={data} />);
    const bar = within(screen.getByRole("link", { name: /RT 01/ })).getByTestId("bar");
    const parts = Array.from(bar.children) as HTMLElement[];
    expect(parts.map((p) => p.dataset.prioritas)).toEqual(["P2", "P4"]);
    expect(parts.map((p) => p.style.flexGrow)).toEqual(["2", "8"]);
  });

  it("highlights RTs needing attention: red border + label at P1 ≥ 2, orange at P1 = 1", () => {
    render(<PetaSebaran data={data} />);
    const rt05 = screen.getByRole("link", { name: /RT 05/ });
    const rt02 = screen.getByRole("link", { name: /RT 02/ });
    const rt01 = screen.getByRole("link", { name: /RT 01/ });
    expect(rt05).toHaveAttribute("data-perhatian", "merah");
    expect(rt05).toHaveTextContent("Perlu perhatian");
    expect(rt02).toHaveAttribute("data-perhatian", "oranye");
    expect(rt02).not.toHaveTextContent("Perlu perhatian");
    expect(rt01).not.toHaveAttribute("data-perhatian");
  });

  it("an RT without lansia shows 0 and an empty bar", () => {
    render(<PetaSebaran data={data} />);
    const rt08 = screen.getByRole("link", { name: /RT 08/ });
    expect(rt08).toHaveTextContent("0 lansia");
    expect(within(rt08).getByTestId("bar").children).toHaveLength(0);
  });

  it("sums the whole RW per priority", () => {
    render(<PetaSebaran data={data} />);
    const total = screen.getByRole("region", { name: "Total RW 03" });
    expect(within(total).getByLabelText("P1: 5")).toBeInTheDocument();
    expect(within(total).getByLabelText("P4: 8")).toBeInTheDocument();
  });

  it("notes lansia without RT and those not yet rated (Revisi 1 §5.6)", () => {
    render(
      <PetaSebaran
        data={buildSebaran([
          { rt: null, prioritas: "P2", jumlah: 3 },
          { rt: "02", prioritas: null, jumlah: 1 },
        ])}
      />,
    );
    expect(screen.getByText("3 lansia belum ada RT")).toBeInTheDocument();
    expect(screen.getByText("1 lansia belum dinilai")).toBeInTheDocument();
  });

  it("has no such notes when every lansia has RT and priority", () => {
    render(<PetaSebaran data={buildSebaran([{ rt: "02", prioritas: "P2", jumlah: 1 }])} />);
    expect(screen.queryByText(/belum ada RT|belum dinilai/)).not.toBeInTheDocument();
  });
});
