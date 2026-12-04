import { expect, test, type Page } from "@playwright/test";

// PRD §10: every screen fits 390 px (and 360 px, common on Android) — no horizontal scroll, nothing pushed
// off-screen, no text cut off (ellipsis on purpose is allowed).
const SITI = "/database/lansia/b0000000-0000-4000-8000-000000000001";
const STATIC_ROUTES = [
  "/",
  "/database",
  "/database/lansia",
  SITI,
  `${SITI}/ubah`,
  `${SITI}/tersimpan`,
  "/database/lansia/baru",
  "/database/panduan",
  "/database/infografik",
  "/kunjungan",
  "/kunjungan/baru",
  "/kunjungan/jadwal",
  "/kunjungan/jadwal?tab=terlambat",
  "/kunjungan/jadwal?tab=akan_datang",
  "/kunjungan/jadwal?tab=selesai",
];

async function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const problems: string[] = [];
    const overflow = document.documentElement.scrollWidth - vw;
    if (overflow > 0) problems.push(`page scrolls sideways by ${overflow}px`);

    const label = (el: Element) =>
      `<${el.tagName.toLowerCase()}> "${(el.textContent ?? "").trim().slice(0, 40)}"`;
    const inScroller = (el: Element) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === "auto" || ox === "scroll") return true;
      }
      return false;
    };

    for (const el of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (el.closest("[aria-hidden='true'], .sr-only")) continue;

      if ((r.right > vw + 1 || r.left < -1) && !inScroller(el)) {
        problems.push(
          `${label(el)} off-screen (${Math.round(r.left)}..${Math.round(r.right)})`,
        );
      }

      const clipsX = style.overflowX === "hidden" || style.overflowX === "clip";
      const ellipsis =
        style.textOverflow === "ellipsis" || style.webkitLineClamp !== "none";
      const hasText = [...el.childNodes].some(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
      );
      if (
        hasText &&
        clipsX &&
        !ellipsis &&
        el.scrollWidth > el.clientWidth + 1
      ) {
        problems.push(`${label(el)} text cut off`);
      }
    }
    return [...new Set(problems)];
  });
}

for (const width of [390, 360]) {
  test.describe(`Layout at ${width} px (PRD §10)`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of STATIC_ROUTES) {
      test(`${path} fits the screen`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        expect(await layoutProblems(page)).toEqual([]);
      });
    }

    test("Laporan Kunjungan fits the screen", async ({ page }) => {
      await page.goto("/kunjungan/jadwal?tab=akan_datang");
      await page.getByRole("link", { name: "Isi Laporan" }).first().click();
      await expect(page).toHaveURL(/\/laporan$/);
      await page.waitForLoadState("networkidle");
      expect(await layoutProblems(page)).toEqual([]);
    });
  });
}
