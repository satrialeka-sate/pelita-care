import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KonfirmasiSheet } from "./konfirmasi-sheet";

const kurang = [
  { label: "RT", langkah: 2 },
  { label: "Prioritas", langkah: 7 },
];

function setup(setujuDidata: boolean | null = false) {
  const props = { onSetujuDidata: vi.fn(), onSimpan: vi.fn(), onBatal: vi.fn() };
  render(<KonfirmasiSheet kurang={kurang} setujuDidata={setujuDidata} {...props} />);
  return props;
}

describe("KonfirmasiSheet (Revisi 1 §5.4)", () => {
  it("is a modal dialog that focuses Simpan when it opens", () => {
    setup();
    expect(screen.getByRole("dialog", { name: "Data belum lengkap" })).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Simpan" })).toHaveFocus();
  });

  it("keeps Tab and Shift+Tab inside the sheet", async () => {
    setup();
    const consent = screen.getByRole("checkbox", { name: "Lansia atau wali sudah setuju didata" });
    const lanjut = screen.getByRole("button", { name: "Lanjut Mengisi" });
    await userEvent.tab();
    expect(lanjut).toHaveFocus();
    await userEvent.tab();
    expect(consent).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(lanjut).toHaveFocus();
  });

  it("reports consent, Simpan and Lanjut Mengisi; other keys do nothing", async () => {
    const props = setup();
    await userEvent.keyboard("a");
    expect(props.onBatal).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(props.onSetujuDidata).toHaveBeenCalledWith(true);
    await userEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect(props.onSimpan).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Lanjut Mengisi" }));
    expect(props.onBatal).toHaveBeenCalledOnce();
  });

  it("has no consent box when consent was already given", () => {
    setup(null);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});
