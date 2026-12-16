import { expect, test } from "@playwright/test";
import { mockAniList, searchResults } from "./anilist-browser";

// M9: what a production deploy needs besides the pages themselves (ADR-0005).

test("every page sends the security headers", async ({ request }) => {
  for (const path of ["/", "/anime/1", "/calendario", "/api/demo-list", "/manifest.webmanifest"]) {
    const response = await request.get(path);
    const headers = response.headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).toContain("connect-src 'self' https://graphql.anilist.co");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("the policy blocks nothing the app uses", async ({ page }) => {
  const blocked: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) blocked.push(message.text());
  });
  await mockAniList(page, [{ status: 200, media: searchResults }]);
  for (const path of ["/", "/anime/1", "/lista", "/calendario", "/statistiche", "/ricerca?q=hoshi"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(blocked).toEqual([]);
});

test("the app can be installed on a phone", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Anime Tracker", start_url: "/", display: "standalone" });
  for (const icon of manifest.icons as { src: string; sizes: string }[]) {
    const response = await request.get(icon.src);
    expect(response.headers()["content-type"], icon.src).toBe("image/png");
  }
  expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === "maskable")).toBe(true);

  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0E0A1F");
});

test("the featured cover is fetched first", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="preconnect"][href="https://s4.anilist.co"]')).toHaveCount(1);
});
