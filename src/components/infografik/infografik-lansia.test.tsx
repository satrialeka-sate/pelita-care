import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildBarisRt,
  buildJenisKelamin,
  buildPrioritas,
  buildUsia,
  buildUsiaRt,
  type DemografiRow,
  type KebutuhanRow,
  type SebaranRow,
  type UsiaRtRow,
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

const KEBUTUHAN: KebutuhanRow[] = [
  { rt: "01", kebutuhan: "kesehatan", jumlah: 3 },
  { rt: "03", kebutuhan: "kesehatan", jumlah: 1 },
  { rt: "03", kebutuhan: "pangan", jumlah: 1 },
];
const USIA_RT: UsiaRtRow[] = [
  { rt: "01", kategori: "70-79", jumlah: 2 },
  { rt: "01", kategori: "80-89", jumlah: 1 },
  { rt: "03", kategori: "70-79", jumlah: 1 },
  { rt: "03", kategori: "belum", jumlah: 2 },
];

const props = (over: Partial<InfografikLansiaProps> = {}): InfografikLansiaProps => ({
  tanggal: "2026-12-08",
  ringkasan: { total: 7, p1: 3, p2: 4, tinggal_sendiri: 2 },
  prioritas: buildPrioritas(SEBARAN),
  sebaranRt: buildBarisRt(SEBARAN),
  usia: buildUsia(DEMOGRAFI),
  jenisKelamin: buildJenisKelamin(DEMOGRAFI),
  usiaRt: buildUsiaRt(USIA_RT),
  kebutuhan: KEBUTUHAN,
  ...over,
});

const kartu = (name: string) => screen.getByRole("region", { name });

describe("InfografikLansia (PRD Revisi 1 §7; charts #133)", () => {
  it("dates the data in Jakarta time", () => {
    render(<InfografikLansia {...props()} />);
    expect(screen.getByText("Data per 8 Des 2026")).toBeInTheDocument();
  });

  describe("card A (#138: total, gender pie, age columns)", () => {
    const a = () => kartu("Berapa lansia yang kita layani?");

    it("links the total to the list; the attention and living-alone tiles are gone", () => {
      render(<InfografikLansia {...props()} />);
      const total = within(a()).getByRole("link", { name: /Total lansia/ });
      expect(total).toHaveAttribute("href", "/database/lansia");
      expect(within(total).getByText("7")).toHaveClass("text-[40px]", "font-bold");
      expect(within(a()).queryByText("Perlu perhatian")).not.toBeInTheDocument();
      expect(within(a()).queryByText("Tinggal sendiri")).not.toBeInTheDocument();
    });

    it("draws a gender pie with the counts written beside it", () => {
      render(<InfografikLansia {...props()} />);
      const pie = within(a()).getByRole("img", { name: "Diagram lingkaran jenis kelamin: Wanita 3, Pria 1" });
      expect([...pie.querySelectorAll("[data-irisan]")].map((p) => p.getAttribute("data-irisan"))).toEqual(["P", "L"]);
      expect(pie.querySelector('[data-irisan="P"]')).toHaveAttribute("fill", "var(--color-chart-a)");
      const legenda = within(a()).getByRole("list", { name: "Jenis kelamin" });
      expect(within(legenda).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Wanita: 3", "Pria: 1"]);
      expect(within(a()).queryByText(/belum diisi/)).not.toBeInTheDocument();
      // No separate gender card any more.
      expect(screen.queryByRole("region", { name: "Perempuan atau laki-laki?" })).not.toBeInTheDocument();
    });

    it("draws a full disc for one gender, nothing for none, and notes the unknown", () => {
      const satu = buildJenisKelamin([{ dimensi: "jenis_kelamin", kategori: "L", jumlah: 2 }]);
      const { unmount } = render(<InfografikLansia {...props({ jenisKelamin: satu })} />);
      const irisan = a().querySelectorAll("[data-irisan]");
      expect(irisan).toHaveLength(1);
      expect(irisan[0].tagName.toLowerCase()).toBe("circle");
      unmount();
      const kosong = buildJenisKelamin([{ dimensi: "jenis_kelamin", kategori: "belum", jumlah: 4 }]);
      render(<InfografikLansia {...props({ jenisKelamin: kosong })} />);
      expect(a().querySelectorAll("[data-irisan]")).toHaveLength(0);
      expect(within(a()).getByText("4 lansia belum diisi jenis kelaminnya")).toBeInTheDocument();
    });

    it("draws one column per age band, the count on its cap", () => {
      render(<InfografikLansia {...props()} />);
      const kolom = [...a().querySelectorAll<HTMLElement>("[data-kolom]")];
      expect(kolom.map((k) => [k.getAttribute("data-kolom"), k.style.height])).toEqual([
        ["60-69", "0%"],
        ["70-79", "100%"],
        ["80-89", "33%"],
        ["90+", "0%"],
      ]);
      expect(kolom[1]).toHaveClass("bg-primary");
      expect(within(a()).getByRole("img", { name: "Kelompok usia: 60–69 0, 70–79 3, 80–89 1, 90+ 0" })).toBeInTheDocument();
    });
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

  describe("RT card (#138: donut of lansia per RT, priority bars of rated lansia only)", () => {
    const rt = () => kartu("Di RT mana lansia kita?");

    it("draws a donut slice per RT with lansia, labelled with its number, and a legend linking to each list", () => {
      render(<InfografikLansia {...props()} />);
      const donut = within(rt()).getByRole("img", { name: /^Diagram lingkaran lansia per RT: RT 01 2, RT 02 0, RT 03 2/ });
      expect([...donut.querySelectorAll("[data-irisan]")].map((p) => p.getAttribute("data-irisan"))).toEqual(["01", "03"]);
      expect([...donut.querySelectorAll("[data-label]")].map((t) => t.textContent)).toEqual(["01", "03"]);
      expect(donut).toHaveTextContent("4");
      const links = within(rt()).getAllByRole("link");
      expect(links).toHaveLength(RT.length);
      expect(within(rt()).getByRole("link", { name: "RT 01: 2 orang" })).toHaveAttribute("href", "/database/lansia?rt=01");
    });

    it("tells the count of a tapped slice", async () => {
      render(<InfografikLansia {...props()} />);
      const slice = rt().querySelector('[data-irisan="03"]')!;
      await userEvent.click(slice);
      expect(within(rt()).getByRole("status")).toHaveTextContent("RT 03: 2 lansia (50%)");
      expect(slice).toHaveAttribute("stroke-width", "34");
    });

    it("alternates two blues between neighbours, a third for the last of an odd count", () => {
      const sebaranRt = buildBarisRt(["01", "02", "03"].map((r) => ({ rt: r, prioritas: "P1", jumlah: 1 })));
      render(<InfografikLansia {...props({ sebaranRt })} />);
      const warna = [...rt().querySelectorAll("[data-irisan]")].map((p) => p.getAttribute("stroke"));
      expect(warna).toEqual(["var(--color-chart-a)", "var(--color-chart-a-muda)", "var(--color-chart-a-tua)"]);
    });

    it("leaves small slices unlabelled", () => {
      const sebaranRt = buildBarisRt([
        { rt: "01", prioritas: "P1", jumlah: 40 },
        { rt: "02", prioritas: "P1", jumlah: 1 },
      ]);
      render(<InfografikLansia {...props({ sebaranRt })} />);
      const donut = within(rt()).getByRole("img", { name: /^Diagram lingkaran lansia per RT/ });
      expect(donut.querySelectorAll("[data-irisan]")).toHaveLength(2);
      expect([...donut.querySelectorAll("[data-label]")].map((t) => t.textContent)).toEqual(["01"]);
    });

    it("draws the priority bars of rated lansia only and notes the rest", () => {
      render(<InfografikLansia {...props()} />);
      const bars = within(rt()).getByRole("img", { name: /^Prioritas per RT/ });
      const rt01 = bars.querySelector<HTMLElement>('[data-baris-rt="01"]')!;
      expect([...rt01.querySelectorAll<HTMLElement>("[data-segmen]")].map((s) => [s.getAttribute("data-segmen"), s.style.width])).toEqual([
        ["P1", "100%"],
      ]);
      expect(rt01.querySelector<HTMLElement>("[data-batang]")!.style.width).toBe("50%");
      expect(rt01).toHaveTextContent("1");
      expect(bars.querySelector('[data-baris-rt="02"] [data-batang]')).toBeNull();
      const legend = within(rt()).getByRole("list", { name: "Keterangan warna" });
      expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
        "P1 Sangat Tinggi",
        "P2 Tinggi",
        "P3 Sedang",
        "P4 Pantau Rutin",
      ]);
      expect(within(rt()).getByText("1 lansia belum dinilai, tidak masuk grafik prioritas.")).toBeInTheDocument();
      expect(within(rt()).queryByText(/belum ada RT/)).not.toBeInTheDocument();
    });

    it("notes lansia without an RT and offers a table", async () => {
      render(<InfografikLansia {...props({ sebaranRt: buildBarisRt([...SEBARAN.slice(2), { rt: null, prioritas: "P2", jumlah: 3 }]) })} />);
      expect(within(rt()).getByText("3 lansia belum ada RT")).toBeInTheDocument();
      expect(within(rt()).queryByText(/belum dinilai, tidak masuk/)).not.toBeInTheDocument();
      await userEvent.click(within(rt()).getByRole("button", { name: "Lihat tabel" }));
      const rows = within(within(rt()).getByRole("table", { name: "Lansia per RT" })).getAllByRole("row");
      expect(rows[0]).toHaveTextContent("RTJumlahP1P2P3P4Belum");
      expect(rows[3]).toHaveTextContent("RT 03200020");
      expect(rows).toHaveLength(RT.length + 1);
    });
  });

  describe("age card (#138: 100% bars per RT and the RW pyramid)", () => {
    const usia = () => kartu("Berapa usia mereka?");

    it("splits each RT into its age bands, the count on the segment where it fits", () => {
      render(<InfografikLansia {...props()} />);
      const bars = within(usia()).getByRole("img", { name: /^Kelompok usia per RT/ });
      const rt01 = bars.querySelector('[data-usia-rt="01"]')!;
      expect([...rt01.querySelectorAll<HTMLElement>("[data-segmen]")].map((s) => [s.getAttribute("data-segmen"), s.style.width, s.textContent])).toEqual([
        ["70-79", "67%", "2"],
        ["80-89", "33%", "1"],
      ]);
      expect(bars.querySelector('[data-usia-rt="02"]')!.querySelectorAll("[data-segmen]")).toHaveLength(0);
      expect(within(usia()).getByRole("list", { name: "Keterangan warna" })).toHaveTextContent("60–69 th70–79 th80–89 th90+ th");
      expect(within(usia()).getByText("2 lansia belum ada tanggal lahir")).toBeInTheDocument();
    });

    it("hides the count on a segment too thin to hold it", () => {
      const usiaRt = buildUsiaRt([
        { rt: "01", kategori: "60-69", jumlah: 19 },
        { rt: "01", kategori: "90+", jumlah: 1 },
      ]);
      render(<InfografikLansia {...props({ usiaRt })} />);
      const segmen = usia().querySelectorAll('[data-usia-rt="01"] [data-segmen]');
      expect([...segmen].map((s) => s.textContent)).toEqual(["19", ""]);
    });

    it("stacks the RW total into a tidy triangle, oldest band on top, the counts written beside it (#140)", () => {
      render(<InfografikLansia {...props()} />);
      const piramida = within(usia()).getByRole("img", { name: "Piramida usia RW 03: 90+ th 0, 80–89 th 1, 70–79 th 3, 60–69 th 0" });
      // Four slices of one triangle, the same height each: the shape stays a triangle whatever the counts.
      expect([...piramida.querySelectorAll("[data-piramida]")].map((p) => [p.getAttribute("data-piramida"), p.getAttribute("points")])).toEqual([
        ["90+", "100,0 100,0 122.5,36 77.5,36"],
        ["80-89", "75,40 125,40 147.5,76 52.5,76"],
        ["70-79", "50,80 150,80 172.5,116 27.5,116"],
        ["60-69", "25,120 175,120 197.5,156 2.5,156"],
      ]);
      expect(piramida).toHaveTextContent("90+ th80–89 th70–79 th60–69 th0130");
    });

    it("shows the bands per RT as a table", async () => {
      render(<InfografikLansia {...props()} />);
      await userEvent.click(within(usia()).getByRole("button", { name: "Lihat tabel" }));
      const rows = within(within(usia()).getByRole("table", { name: "Kelompok usia per RT" })).getAllByRole("row");
      expect(rows[0]).toHaveTextContent("RT60–6970–7980–8990+");
      expect(rows[1]).toHaveTextContent("RT 010210");
      expect(rows).toHaveLength(RT.length + 1);
    });
  });

  describe("needs bars (#138: per RT or the whole RW)", () => {
    const c = () => kartu("Apa yang paling dibutuhkan?");

    it("ranks the six needs of the whole RW with one-colour bars, the count at the tip", async () => {
      render(<InfografikLansia {...props()} />);
      const pilih = within(c()).getByRole("combobox", { name: "Pilih wilayah" });
      expect(pilih).toHaveValue("");
      expect(within(pilih).getAllByRole("option").map((o) => o.textContent)).toEqual([
        "RW 03 (RT 01–10)",
        ...RT.map((r) => r.label),
      ]);
      const items = within(c()).getAllByRole("listitem");
      expect(items).toHaveLength(6);
      expect(items[0]).toHaveTextContent("Kesehatan/obat4");
      expect(items[1]).toHaveTextContent("Pangan1");
      const bars = c().querySelectorAll<HTMLElement>("[data-batang]");
      expect(bars[0].style.width).toBe("100%");
      expect(bars[1].style.width).toBe("25%");
      expect(bars[0]).toHaveClass("bg-primary");
      expect(items[0].querySelector("svg")).toBeInTheDocument();
      expect(within(c()).getByText("Satu lansia bisa punya lebih dari satu kebutuhan.")).toBeInTheDocument();
      await userEvent.click(within(c()).getByRole("button", { name: "Lihat tabel" }));
      expect(within(c()).getByRole("table", { name: "Kebutuhan lansia RW 03 (RT 01–10)" })).toHaveTextContent("Kesehatan/obat4");
    });

    it("counts one RT when it is picked", async () => {
      render(<InfografikLansia {...props()} />);
      await userEvent.selectOptions(within(c()).getByRole("combobox", { name: "Pilih wilayah" }), "03");
      const items = within(c()).getAllByRole("listitem");
      expect(items[0]).toHaveTextContent("Kesehatan/obat1");
      expect(items[1]).toHaveTextContent("Pangan1");
      await userEvent.click(within(c()).getByRole("button", { name: "Lihat tabel" }));
      expect(within(c()).getByRole("table", { name: "Kebutuhan lansia RT 03" })).toHaveTextContent("Pangan1");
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
