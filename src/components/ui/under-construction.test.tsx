import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { UnderConstructionTrigger } from "./under-construction";

const renderTrigger = () =>
  render(
    <UnderConstructionTrigger className="trigger">
      <span>4. Berbagi</span>
    </UnderConstructionTrigger>,
  );

const openModal = async () => {
  renderTrigger();
  await userEvent.click(screen.getByRole("button", { name: "4. Berbagi" }));
  return screen.getByRole("dialog");
};

describe("UnderConstructionTrigger", () => {
  it("starts closed", () => {
    renderTrigger();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "4. Berbagi" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger.className).toContain("trigger");
  });

  it("opens an accessible modal with the PRD copy", async () => {
    const dialog = await openModal();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    // Source text is mixed case (read naturally by screen readers); CSS uppercases it.
    expect(dialog).toHaveAccessibleName(/^under construction$/i);
    expect(screen.getByRole("heading", { name: /under construction/i }).className).toContain(
      "uppercase",
    );
    expect(dialog).toHaveAccessibleDescription("Menu ini sedang dibuat.");
    expect(screen.getByRole("button", { name: "4. Berbagi" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("dims the page with a 45% dark backdrop", async () => {
    await openModal();
    expect(screen.getByTestId("modal-backdrop").className).toContain("bg-black/45");
  });

  it("moves focus to Tutup when opened", async () => {
    await openModal();
    expect(screen.getByRole("button", { name: "Tutup" })).toHaveFocus();
  });

  it("closes with Tutup and returns focus to the menu item", async () => {
    await openModal();
    await userEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "4. Berbagi" })).toHaveFocus();
  });

  it("closes with the Escape key", async () => {
    await openModal();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes when the dark backdrop is tapped", async () => {
    await openModal();
    await userEvent.click(screen.getByTestId("modal-backdrop"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // corner cases
  it("stays open when the white card itself is tapped", async () => {
    const dialog = await openModal();
    await userEvent.click(dialog);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("ignores other keys while open", async () => {
    await openModal();
    await userEvent.keyboard("a{ArrowDown}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("can be opened again after closing", async () => {
    await openModal();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "4. Berbagi" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps Tab focus inside the modal (focus trap)", async () => {
    await openModal();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Tutup" })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Tutup" })).toHaveFocus();
  });
});
