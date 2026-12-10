import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildBarisRt,
  buildJenisKelamin,
  buildKebutuhan,
  buildPrioritas,
  buildUsia,
  type DemografiRow,
  type SebaranRow,
} from "@/lib/infografik";
import { RT } from "@/lib/options";
import { InfografikLansia, type InfografikLansiaProps } from "./infografik-lansia";

const SEBARAN: SebaranRow[] = [
  { rt: "01", prioritas: "P1", jumlah: 1 },
  { rt: "01", prioritas: null, jumlah: 1 },
  { rt: "03", prioritas: "P4", jumlah: 2 },
];
const DEMOGRAFI: DemografiRow[] = [
  { dimensi: "usia", kategori: "70-79", jumlah: 3 },
  { dimensi: "usia", kategori: "80-89", jumlah: 1 },
  { dimensi: "usia", kategori: "belum", jumlah: 2 },
  { dimensi: "jenis_kelamin", kategori: "P", jumlah: 3 },
  { dimensi: "jenis_kelamin", kategori: "L", jumlah: 1 },
];

const props = (over: Partial<InfografikLansiaProps> = {}): InfografikLansiaProps => ({
  tanggal: "2026-12-08",
  ringkasan: { total: 7, p1: 3, p2: 4, tinggal_sendiri: 2 },
  prioritas: buildPrioritas(SEBARAN),
  sebaranRt: buildBarisRt(SEBARAN),
  usia: buildUsia(DEMOGRAFI),
  jenisKelamin: buildJenisKelamin(DEMOGRAFI),
  kebutuhan: buildKebutuhan([
    { kebutuhan: "kesehatan", jumlah: 4 },
    { kebutuhan: "pangan", jumlah: 1 },
  ]),
  ...over,
});

const kartu = (name: string) => screen.getByRole("region", { name });

describe("InfografikLansia (PRD Revisi 1 §7; charts #133)", () => {
  it("dates the data in Jakarta time", () => {
    render(<InfografikLansia {...props()} />);
    expect(screen.getByText("Data per 8 Des 2026")).toBeInTheDocument();
  });

  it("card A: total links to the list, attention in red with P1 and P2, living alone", () => {
    render(<InfografikLansia {...props()} />);
    const a = kartu("Berapa lansia yang kita layani?");
    const total = within(a).getByRole("link", { name: /Total lansia/ });
    expect(total).toHaveAttribute("href", "/database/lansia");
    expect(within(total).getByText("7")).toHaveClass("text-[40px]", "font-bold");
    const perhatian = within(a).getByText("Perlu perhatian").parentElement!;
    expect(within(perhatian).getByText("7")).toHaveClass("text-p1");
    expect(perhatian).toHaveTextContent("P1: 3 · P2: 4");
    expect(within(a).getByText("Tinggal sendiri").parentElement).toHaveTextContent("2");
  });

  describe("priority donut", () => {
    const donut = () => kartu("Seberapa mendesak keadaan mereka?");

    it("draws one slice per priority with lansia, the total in the middle, and a legend with counts and shares", () => {
      render(<InfografikLansia {...props()} />);
      const chart = within(donut()).getByRole("img", { name: /^Diagram lingkaran prioritas/ });
      expect(chart).toHaveAccessibleName(
        "Diagram lingkaran prioritas: P1 Sangat Tinggi 1, P2 Tinggi 0, P3 Sedang 0, P4 Pantau Rutin 2, Belum dinilai 1",
      );
      expect([...chart.querySelectorAll("[data-irisan]")].map((p) => p.getAttribute("data-irisan"))).toEqual([
        "P1",
        "P4",
        "belum",
      ]);
      expect(chart).toHaveTextContent("4");
      expect(chart).toHaveTextContent("lansia");
      const legend = within(donut()).getByRole("list", { name: "Keterangan warna" });
      expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
        "P1 Sangat Tinggi125%",
        "P2 Tinggi00%",
        "P3 Sedang00%",
        "P4 Pantau Rutin250%",
        "Belum dinilai125%",
      ]);
    });

    it("draws a full ring for a single priority", async () => {
      render(<InfografikLansia {...props({ prioritas: buildPrioritas([{ rt: "01", prioritas: "P2", jumlah: 3 }]) })} />);
      const slices = donut().querySelectorAll("[data-irisan]");
      expect(slices).toHaveLength(1);
      expect(slices[0].tagName.toLowerCase()).toBe("circle");
      await userEvent.click(slices[0]);
      expect(within(donut()).getByRole("status")).toHaveTextContent("P2 Tinggi: 3 lansia (100%)");
      expect(slices[0]).toHaveAttribute("stroke-width", "34");
    });

    it("tells the value of a tapped slice", async () => {
      render(<InfografikLansia {...props()} />);
      const readout = within(donut()).getByRole("status");
      expect(readout).toHaveTextContent("Ketuk bagian grafik untuk melihat angkanya.");
      await userEvent.click(within(donut()).getByRole("button", { name: "P4 Pantau Rutin: 2 lansia (50%)" }));
      expect(readout).toHaveTextContent("P4 Pantau Rutin: 2 lansia (50%)");
      expect(within(donut()).getByRole("button", { name: "P4 Pantau Rutin: 2 lansia (50%)" })).toHaveAttribute("aria-pressed", "true");
      // Tapping the slice itself does the same and thickens it.
      const p1 = donut().querySelector('[data-irisan="P1"]')!;
      await userEvent.click(p1);
      expect(readout).toHaveTextContent("P1 Sangat Tinggi: 1 lansia (25%)");
      expect(p1).toHaveAttribute("stroke-width", "34");
    });

    it("shows the same numbers as a table", async () => {
      render(<InfografikLansia {...props()} />);
      await userEvent.click(within(donut()).getByRole("button", { name: "Lihat tabel" }));
      const table = within(donut()).getByRole("table", { name: "Prioritas lansia" });
      expect(within(table).getAllByRole("row").map((r) => r.textContent)).toEqual([
        "PrioritasJumlahPersen",
        "P1 Sangat Tinggi125%",
        "P2 Tinggi00%",
        "P3 Sedang00%",
        "P4 Pantau Rutin250%",
        "Belum dinilai125%",
      ]);
      expect(within(donut()).queryByRole("img")).not.toBeInTheDocument();
      await userEvent.click(within(donut()).getByRole("button", { name: "Lihat grafik" }));
      expect(within(donut()).getByRole("img")).toBeInTheDocument();
    });
  });

  describe("RT bars", () => {
    const rt = () => kartu("Di RT mana lansia kita?");

    it("draws a stacked bar per RT, total at the tip, linking to the filtered list", () => {
      render(<InfografikLansia {...props()} />);
      expect(within(rt()).getAllByRole("link")).toHaveLength(RT.length);
      const rt01 = within(rt()).getByRole("link", { name: "RT 01: 2 lansia" });
      expect(rt01).toHaveAttribute("href", "/database/lansia?rt=01");
      const segmen = [...rt01.querySelectorAll<HTMLElement>("[data-segmen]")];
      expect(segmen.map((s) => [s.getAttribute("data-segmen"), s.style.width])).toEqual([
        ["P1", "50%"],
        ["belum", "50%"],
      ]);
      expect(rt01).toHaveTextContent("2");
      const rt03 = within(rt()).getByRole("link", { name: "RT 03: 2 lansia" });
      expect(rt03.querySelector<HTMLElement>("[data-batang]")!.style.width).toBe("100%");
      expect(within(rt()).getByRole("link", { name: "RT 02: 0 lansia" }).querySelectorAll("[data-segmen]")).toHaveLength(0);
      expect(within(rt()).getByRole("list", { name: "Keterangan warna" })).toBeInTheDocument();
      expect(within(rt()).queryByText(/belum ada RT/)).not.toBeInTheDocument();
    });

    it("notes lansia without an RT and offers a table", async () => {
      render(<InfografikLansia {...props({ sebaranRt: buildBarisRt([...SEBARAN, { rt: null, prioritas: "P2", jumlah: 3 }]) })} />);
      expect(within(rt()).getByText("3 lansia belum ada RT")).toBeInTheDocument();
      await userEvent.click(within(rt()).getByRole("button", { name: "Lihat tabel" }));
      const rows = within(within(rt()).getByRole("table", { name: "Lansia per RT" })).getAllByRole("row");
      expect(rows[0]).toHaveTextContent("RTP1P2P3P4BelumTotal");
      expect(rows[1]).toHaveTextContent("RT 01100012");
      expect(rows).toHaveLength(RT.length + 1);
    });
  });

  describe("age columns", () => {
    it("draws one column per age band, the count on its cap, and notes missing birth dates", async () => {
      render(<InfografikLansia {...props()} />);
      const usia = kartu("Berapa usia mereka?");
      const kolom = [...usia.querySelectorAll<HTMLElement>("[data-kolom]")];
      expect(kolom.map((k) => [k.getAttribute("data-kolom"), k.style.height])).toEqual([
        ["60-69", "0%"],
        ["70-79", "100%"],
        ["80-89", "33%"],
        ["90+", "0%"],
      ]);
      expect(kolom[1]).toHaveClass("bg-primary");
      expect(within(usia).getByRole("img", { name: "Kelompok usia: 60–69 0, 70–79 3, 80–89 1, 90+ 0" })).toBeInTheDocument();
      expect(within(usia).getByText("2 lansia belum ada tanggal lahir")).toBeInTheDocument();
      await userEvent.click(within(usia).getByRole("button", { name: "Lihat tabel" }));
      expect(within(usia).getByRole("table", { name: "Kelompok usia" })).toHaveTextContent("70–793");
    });
  });

  describe("gender bar", () => {
    it("splits one bar into women and men with a legend of counts and shares", async () => {
      render(<InfografikLansia {...props()} />);
      const jk = kartu("Perempuan atau laki-laki?");
      const segmen = [...jk.querySelectorAll<HTMLElement>("[data-segmen]")];
      expect(segmen.map((s) => [s.getAttribute("data-segmen"), s.style.width])).toEqual([
        ["P", "75%"],
        ["L", "25%"],
      ]);
      expect(within(within(jk).getByRole("list", { name: "Keterangan warna" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
        "Perempuan375%",
        "Laki-laki125%",
      ]);
      expect(within(jk).queryByText(/belum diisi/)).not.toBeInTheDocument();
      await userEvent.click(within(jk).getByRole("button", { name: "Lihat tabel" }));
      expect(within(jk).getByRole("table", { name: "Jenis kelamin" })).toHaveTextContent("Perempuan375%");
    });

    it("notes lansia whose gender is not filled in", () => {
      const jenisKelamin = buildJenisKelamin([{ dimensi: "jenis_kelamin", kategori: "belum", jumlah: 4 }]);
      render(<InfografikLansia {...props({ jenisKelamin })} />);
      const jk = kartu("Perempuan atau laki-laki?");
      expect(within(jk).getByText("4 lansia belum diisi jenis kelaminnya")).toBeInTheDocument();
      expect(jk.querySelectorAll("[data-segmen]")).toHaveLength(0);
    });
  });

  describe("needs bars", () => {
    it("ranks the six needs with one-colour bars, the count at the tip", async () => {
      render(<InfografikLansia {...props()} />);
      const c = kartu("Apa yang paling dibutuhkan?");
      const items = within(c).getAllByRole("listitem");
      expect(items).toHaveLength(6);
      expect(items[0]).toHaveTextContent("Kesehatan/obat4");
      expect(items[1]).toHaveTextContent("Pangan1");
      const bars = c.querySelectorAll<HTMLElement>("[data-batang]");
      expect(bars[0].style.width).toBe("100%");
      expect(bars[1].style.width).toBe("25%");
      expect(bars[0]).toHaveClass("bg-primary");
      expect(items[0].querySelector("svg")).toBeInTheDocument();
      expect(within(c).getByText("Satu lansia bisa punya lebih dari satu kebutuhan.")).toBeInTheDocument();
      await userEvent.click(within(c).getByRole("button", { name: "Lihat tabel" }));
      expect(within(c).getByRole("table", { name: "Kebutuhan lansia" })).toHaveTextContent("Kesehatan/obat4");
    });
  });

  it("shows an empty state without active lansia", () => {
    render(<InfografikLansia {...props({ ringkasan: { total: 0, p1: 0, p2: 0, tinggal_sendiri: 0 } })} />);
    expect(screen.getByText("Belum ada data lansia.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tambah Data Lansia" })).toHaveAttribute("href", "/database/lansia/baru");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("never uses text below 14 px", () => {
    const { container } = render(<InfografikLansia {...props()} />);
    expect(container.innerHTML).not.toMatch(/text-caption|text-xs|text-\[1[0-3]px\]|font-size="1[0-3]"/);
  });
});

describe("flipping a card between chart and table (#135)", () => {
  type Putaran = { keyframes: Keyframe[]; opsi: KeyframeAnimationOptions; selesai: () => void };
  let putaran: Putaran[] = [];

  /** jsdom has no Web Animations: stand one in that finishes when the test says so. */
  function pasangAnimasi({ kurangiGerak = false } = {}) {
    putaran = [];
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: kurangiGerak && q === "(prefers-reduced-motion: reduce)" }));
    Element.prototype.animate = vi.fn(function (this: Element, keyframes: Keyframe[], opsi: KeyframeAnimationOptions) {
      let selesai!: () => void;
      const finished = new Promise<void>((r) => (selesai = r));
      putaran.push({ keyframes, opsi, selesai });
      return { finished } as unknown as Animation;
    }) as unknown as Element["animate"];
  }
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (Element.prototype as Partial<Element>).animate;
  });

  const kartuPrioritas = () => screen.getByRole("region", { name: "Seberapa mendesak keadaan mereka?" });

  it("turns the card edge-on, swaps chart for table, then turns it back to face the reader", async () => {
    pasangAnimasi();
    render(<InfografikLansia {...props()} />);
    const tombol = within(kartuPrioritas()).getByRole("button", { name: "Lihat tabel" });
    await userEvent.click(tombol);

    // First half: the card turns away; the chart still shows.
    expect(putaran).toHaveLength(1);
    expect(Element.prototype.animate).toHaveBeenLastCalledWith(expect.any(Array), expect.any(Object));
    expect(vi.mocked(Element.prototype.animate).mock.contexts[0]).toBe(kartuPrioritas());
    expect(putaran[0].keyframes.at(-1)!.transform).toMatch(/rotateY\(90deg\)/);
    expect(putaran[0].opsi.duration).toBeGreaterThanOrEqual(150);
    expect(within(kartuPrioritas()).getByRole("img")).toBeInTheDocument();

    // Tapping again mid-turn does nothing.
    await userEvent.click(tombol);
    expect(putaran).toHaveLength(1);

    // Edge-on: the table takes the chart's place, the second half turns it back.
    await act(async () => putaran[0].selesai());
    expect(within(kartuPrioritas()).getByRole("table", { name: "Prioritas lansia" })).toBeInTheDocument();
    expect(putaran).toHaveLength(2);
    expect(putaran[1].keyframes[0].transform).toMatch(/rotateY\(-90deg\)/);
    expect(putaran[1].keyframes.at(-1)!.transform).toMatch(/rotateY\(0deg\)/);
    expect(tombol).toHaveFocus();
    expect(tombol).toHaveTextContent("Lihat grafik");
    expect(tombol).toHaveAttribute("aria-disabled", "true");

    await act(async () => putaran[1].selesai());
    expect(tombol).not.toHaveAttribute("aria-disabled");

    // And back to the chart the same way.
    await userEvent.click(tombol);
    await act(async () => putaran[2].selesai());
    expect(within(kartuPrioritas()).getByRole("img")).toBeInTheDocument();
    expect(putaran).toHaveLength(4);
  });

  it("swaps at once without turning when the reader asks for less motion", async () => {
    pasangAnimasi({ kurangiGerak: true });
    render(<InfografikLansia {...props()} />);
    await userEvent.click(within(kartuPrioritas()).getByRole("button", { name: "Lihat tabel" }));
    expect(putaran).toHaveLength(0);
    expect(within(kartuPrioritas()).getByRole("table")).toBeInTheDocument();
  });
});
