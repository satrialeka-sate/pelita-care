import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmptyState } from "./empty-state";
import { FilterChips } from "./filter-chips";
import { LansiaCard } from "./lansia-card";
import { RtSelect } from "./rt-select";
import { SearchPill } from "./search-pill";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const siti = {
  id: "b0000000-0000-4000-8000-000000000001",
  kode: "PC-RW03-0001",
  nama_lengkap: "Siti Aminah",
  nama_panggilan: "Mbah Siti",
  usia: 81,
  rt: "01",
  prioritas: "P1",
  status: "aktif",
  data_lengkap: true,
  foto_url: null,
} as const;

describe("LansiaCard (PRD 5.3)", () => {
  it("links to the detail page", () => {
    render(<LansiaCard lansia={siti} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", `/database/lansia/${siti.id}`);
  });

  it("shows name, nickname · age · RT and the priority badge", () => {
    render(<LansiaCard lansia={siti} />);
    const card = screen.getByRole("link");
    expect(within(card).getByRole("heading", { name: "Siti Aminah" })).toBeInTheDocument();
    expect(card).toHaveTextContent("“Mbah Siti” · 81 th · RT 01");
    expect(within(card).getByText("P1 · Sangat Tinggi")).toBeInTheDocument();
  });

  it("colors the initials avatar by priority", () => {
    render(<LansiaCard lansia={{ ...siti, prioritas: "P3" }} />);
    const avatar = screen.getByText("SA");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(avatar.className).toContain("bg-p3-bg");
  });

  // Revisi 1 §3.1: the newest photo, square; the name is written next to it.
  it("shows the photo thumbnail instead of the initials", () => {
    const { container } = render(<LansiaCard lansia={{ ...siti, foto_url: "https://x/thumb" }} />);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://x/thumb");
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(screen.queryByText("SA")).not.toBeInTheDocument();
  });

  it("drops the nickname part when there is none", () => {
    render(<LansiaCard lansia={{ ...siti, nama_panggilan: null }} />);
    expect(screen.getByRole("link")).toHaveTextContent("81 th · RT 01");
    expect(screen.getByRole("link")).not.toHaveTextContent("“");
  });

  // Revisi 1 §5.5
  it("flags incomplete data with a 'Belum lengkap' pill next to the badge", () => {
    render(<LansiaCard lansia={{ ...siti, data_lengkap: false }} />);
    expect(within(screen.getByRole("link")).getByText("Belum lengkap")).toBeInTheDocument();
  });

  it("has no 'Belum lengkap' pill when the data is complete", () => {
    render(<LansiaCard lansia={siti} />);
    expect(screen.queryByText("Belum lengkap")).not.toBeInTheDocument();
  });

  it("shows 'RT –', a grey avatar and 'Belum dinilai' for empty RT, age and priority", () => {
    render(<LansiaCard lansia={{ ...siti, nama_panggilan: null, usia: null, rt: null, prioritas: null }} />);
    expect(screen.getByRole("link")).toHaveTextContent("RT –");
    expect(screen.getByRole("link")).not.toHaveTextContent("th ·");
    expect(screen.getByText("Belum dinilai")).toBeInTheDocument();
    expect(screen.getByText("SA").className).toContain("bg-input");
  });

  it("does not show living situation or visit date (PRD 5.3)", () => {
    render(<LansiaCard lansia={siti} />);
    expect(screen.getByRole("link")).not.toHaveTextContent(/tinggal|kunjungan/i);
  });
});

describe("FilterChips", () => {
  const counts = { P1: 2, P2: 1, P3: 2, P4: 2, belum: 3 };

  it("shows Semua, P1-P4 and Belum lengkap with active counts", () => {
    render(<FilterChips filter={{}} counts={counts} />);
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual([
      "Semua",
      "P1 (2)",
      "P2 (1)",
      "P3 (2)",
      "P4 (2)",
      "Belum lengkap (3)",
    ]);
  });

  // Revisi 1 §5.5: one chip at a time; Belum lengkap replaces a priority.
  it("switches between a priority and Belum lengkap, keeping search and RT", () => {
    render(<FilterChips filter={{ rt: "02", prioritas: "P1" }} counts={counts} />);
    expect(screen.getByRole("link", { name: "Belum lengkap (3)" })).toHaveAttribute(
      "href",
      "/database/lansia?rt=02&lengkap=belum",
    );
  });

  it("marks Belum lengkap as current and clears it from a priority chip", () => {
    render(<FilterChips filter={{ belumLengkap: true }} counts={counts} />);
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("Belum lengkap (3)");
    expect(screen.getByRole("link", { name: "P2 (1)" })).toHaveAttribute("href", "/database/lansia?p=P2");
    expect(screen.getByRole("link", { name: "Semua" })).toHaveAttribute("href", "/database/lansia");
  });

  it("marks Semua as current when no priority is chosen", () => {
    render(<FilterChips filter={{}} counts={counts} />);
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("Semua");
  });

  it("keeps search and RT when switching priority", () => {
    render(<FilterChips filter={{ search: "siti", rt: "01", prioritas: "P1" }} counts={counts} />);
    expect(screen.getByRole("link", { name: "P2 (1)" })).toHaveAttribute(
      "href",
      "/database/lansia?cari=siti&p=P2&rt=01",
    );
    expect(screen.getByRole("link", { name: "Semua" })).toHaveAttribute(
      "href",
      "/database/lansia?cari=siti&rt=01",
    );
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("P1 (2)");
  });
});

describe("RtSelect", () => {
  beforeEach(() => push.mockClear());

  it("offers Semua RT and RT 01-10 (#131)", () => {
    render(<RtSelect filter={{}} />);
    const select = screen.getByLabelText("Filter RT");
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Semua RT",
      ...["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"].map((rt) => `RT ${rt}`),
    ]);
  });

  it("navigates to the filtered URL, keeping the other filters", async () => {
    render(<RtSelect filter={{ prioritas: "P1" }} />);
    await userEvent.selectOptions(screen.getByLabelText("Filter RT"), "05");
    expect(push).toHaveBeenCalledWith("/database/lansia?p=P1&rt=05");
  });

  it("clears the RT filter with Semua RT", async () => {
    render(<RtSelect filter={{ rt: "05" }} />);
    expect(screen.getByLabelText("Filter RT")).toHaveValue("05");
    await userEvent.selectOptions(screen.getByLabelText("Filter RT"), "");
    expect(push).toHaveBeenCalledWith("/database/lansia");
  });
});

describe("SearchPill", () => {
  it("is a GET form on the list page (no client state needed)", () => {
    const { container } = render(<SearchPill filter={{}} />);
    const form = container.querySelector("form")!;
    expect(form).toHaveAttribute("method", "get");
    expect(form).toHaveAttribute("action", "/database/lansia");
    expect(screen.getByRole("searchbox", { name: "Cari lansia" })).toHaveAttribute("name", "cari");
    expect(screen.getByRole("button", { name: "Cari" })).toHaveAttribute("type", "submit");
  });

  it("prefills the current search and carries the other filters along", () => {
    const { container } = render(<SearchPill filter={{ search: "siti", prioritas: "P1", rt: "02" }} />);
    expect(screen.getByRole("searchbox")).toHaveValue("siti");
    const hidden = [...container.querySelectorAll('input[type="hidden"]')].map((i) => [
      i.getAttribute("name"),
      i.getAttribute("value"),
    ]);
    expect(hidden).toEqual([
      ["p", "P1"],
      ["rt", "02"],
    ]);
  });

  it("does not add hidden fields for filters that are not set", () => {
    const { container } = render(<SearchPill filter={{}} />);
    expect(container.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
  });
});

describe("EmptyState", () => {
  it("invites adding the first lansia when there is no data (PRD 5.3)", () => {
    render(<EmptyState filtered={false} />);
    expect(screen.getByText("Belum ada data lansia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tambah Lansia" })).toHaveAttribute(
      "href",
      "/database/lansia/baru",
    );
  });

  it("offers to clear filters when filters hide everything", () => {
    render(<EmptyState filtered />);
    expect(screen.getByText("Tidak ada lansia yang cocok")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hapus filter" })).toHaveAttribute("href", "/database/lansia");
  });
});
