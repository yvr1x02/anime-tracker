import { type Page, expect, test } from "@playwright/test";
import { logIn, resetMyList } from "./session";

const disclaimer =
  "Anime Tracker è un client non ufficiale per AniList, non affiliato ad AniList. Dati forniti da AniList.";

for (const path of ["/", "/pagina-che-non-esiste"]) {
  test(`footer with the AniList disclaimer on ${path}`, async ({ page }) => {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer).toHaveText(disclaimer);
    await expect(footer.getByRole("link", { name: "AniList" })).toHaveAttribute(
      "href",
      "https://anilist.co",
    );
  });
}

test("Italian 404 page", async ({ page }) => {
  const response = await page.goto("/pagina-che-non-esiste");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "Pagina non trovata" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Pagina non trovata · Anime Tracker");
});

test("skip link moves keyboard focus past the header", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Vai al contenuto" })).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenuto$/);

  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCount(1);
  // The site header (banner), not the Home's own season header inside <main>.
  await expect(page.getByRole("banner").locator(":focus")).toHaveCount(0);
});

test.describe("on a 390px phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // Regression: the focused skip link used to cover the app name in the header.
  test("focused skip link sits above the header", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Vai al contenuto" });
    await expect(skipLink).toBeFocused();

    const skip = await skipLink.boundingBox();
    const header = await page.getByRole("banner").boundingBox();
    expect(skip!.y + skip!.height).toBeLessThanOrEqual(header!.y);

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflows).toBe(false);
  });
});

test("the header has La mia lista, Calendario and Statistiche, then Cerca with its shortcut", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principale" });

  await expect(nav.getByRole("link")).toHaveText(["La mia lista", "Calendario", "Statistiche"]);
  const search = page.getByRole("banner").getByRole("button", { name: "Cerca", exact: true });
  await expect(search).toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K");
  await expect(search.locator("kbd")).toHaveText(/^(⌘K|Ctrl K)$/);
  await expect(page.locator(".bottom-nav")).toBeHidden();
});

test.describe("header on a 360px phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("one row: the name, the lens named Cerca and Accedi, with no sideways scroll", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");

    await expect(header.getByRole("button", { name: "Cerca", exact: true })).toBeVisible();
    await expect(header.getByRole("button", { name: "Cerca", exact: true }).locator("kbd")).toBeHidden();
    await expect(header.getByRole("link", { name: "Accedi" })).toBeVisible();
    expect((await header.boundingBox())!.height).toBe(64);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });

  test("the bar at the bottom has the four places, the current one marked, each at least 44px", async ({ page }) => {
    await page.goto("/calendario");
    const nav = page.getByRole("navigation", { name: "Principale" });
    const items = nav.getByRole("link");

    await expect(items).toHaveText(["Home", "La mia lista", "Calendario", "Statistiche"]);
    await expect(items.nth(2)).toHaveAttribute("aria-current", "page");
    const box = (await nav.boundingBox())!;
    expect(box.y + box.height).toBe(780);
    for (const item of await items.all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await items.getByText("Statistiche").click();
    await expect(page).toHaveURL(/\/statistiche$/);
    await expect(items.nth(3)).toHaveAttribute("aria-current", "page");
  });

  test("the page keeps room for the bar: the footer ends above it", async ({ page }) => {
    await page.goto("/accesso");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const footer = (await page.getByRole("contentinfo").boundingBox())!;
    const nav = (await page.getByRole("navigation", { name: "Principale" }).boundingBox())!;
    expect(footer.y + footer.height).toBeLessThanOrEqual(nav.y + 1);
  });
});

test("robots.txt asks every crawler to stay out (ADR-0003)", async ({ request }) => {
  const response = await request.get("/robots.txt");

  expect(response.status()).toBe(200);
  expect(await response.text()).toMatch(/^User-Agent: \*\nDisallow: \/$/m);
});

// WCAG 1.4.10: at 320px nothing scrolls sideways (scrollers like the filter rows and the airing strip scroll inside).
const fitsWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("at 320px no page scrolls sideways, logged out", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ["/", "/ricerca", "/anime/1", "/anime/14", "/studio/10", "/persona/601", "/lista", "/calendario", "/statistiche", "/accesso", "/pagina-che-non-esiste"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The Detail's kanji slide in for half a second: measured once they have settled.
    await page.waitForTimeout(path.startsWith("/anime/") ? 800 : 0);
    expect({ path, overflow: await fitsWidth(page) }).toEqual({ path, overflow: 0 });
  }
});

test("at 320px no page scrolls sideways, logged in", async ({ page, request }) => {
  await resetMyList(request);
  await page.setViewportSize({ width: 320, height: 700 });
  await logIn(page, "/");
  for (const path of ["/", "/lista", "/statistiche", "/calendario"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect({ path, overflow: await fitsWidth(page) }).toEqual({ path, overflow: 0 });
  }
});

// docs/DESIGN.md: targets at least 44×44px. Two found under it in M8.
test("Esci and the score chart's table toggle are 44px to touch on a phone", async ({ page, request }) => {
  await resetMyList(request);
  await page.setViewportSize({ width: 390, height: 844 });
  await logIn(page, "/statistiche");

  const esci = (await page.getByRole("banner").getByRole("button", { name: "Esci" }).boundingBox())!;
  expect(Math.min(esci.width, esci.height)).toBeGreaterThanOrEqual(44);
  const toggle = (await page.locator("summary", { hasText: "Dati del grafico in tabella" }).boundingBox())!;
  expect(toggle.height).toBeGreaterThanOrEqual(44);
});
