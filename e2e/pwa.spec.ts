import { expect, test } from "@playwright/test";

test.describe("PWA install", () => {
  test("serves the manifest without credentials", async ({ baseURL }) => {
    // Plain fetch: browsers request the manifest without Basic Auth.
    const res = await fetch(`${baseURL}/manifest.webmanifest`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.name).toBe("Pelita Care");
    expect(body.display).toBe("standalone");

    for (const icon of body.icons as { src: string }[]) {
      const img = await fetch(`${baseURL}${icon.src}`);
      expect(img.status, icon.src).toBe(200);
      expect(img.headers.get("content-type")).toBe("image/png");
    }
  });

  test("links the manifest and the iPhone home-screen icon", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/manifest.webmanifest",
    );
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      "href",
      "/brand/apple-touch-icon.png",
    );
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
      "content",
      "Pelita Care",
    );
  });
});
