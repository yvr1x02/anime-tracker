import { expect, test } from "@playwright/test";
import { mockAniList, searchResults } from "./anilist-browser";
import { e2eOAuth } from "./secrets";
import { resetMyList } from "./session";

// ADR-0006: Italian at the usual addresses, English under /en with English addresses. Only the address says
// the language: nothing is guessed from the browser and nothing is stored.

test.beforeEach(async ({ request }) => {
  await resetMyList(request);
});

test("the English Home speaks English and keeps /en in its links", async ({ page }) => {
  await page.goto("/en");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Current season")).toBeVisible();
  await expect(page.getByRole("article", { name: "Hoshi no Kioku" })).toContainText("No. 1 of the season");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Log in" })).toBeVisible();

  await header.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Calendar" }).click();
  await expect(page).toHaveURL("/en/calendar");
  await expect(page.getByRole("heading", { level: 1, name: "Calendar" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Which anime" })).toBeVisible();
});

test("a browser in English still gets Italian at the usual addresses", async ({ browser }) => {
  const context = await browser.newContext({ locale: "en-US" });
  await context.addCookies([{ name: "welcomed", value: "1", url: "http://localhost:3100" }]);
  const page = await context.newPage();
  const response = await page.goto("/lista");

  expect(response?.url()).toMatch(/\/lista$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La mia lista");
  await context.close();
});

test("the switch goes to the same page in the other language, with its query", async ({ page }) => {
  await mockAniList(page, [
    { status: 200, media: searchResults },
    { status: 200, media: searchResults },
  ]);
  await page.goto("/ricerca?q=hoshi");
  await expect(page.getByRole("article")).toHaveCount(2);

  const toEnglish = page.getByRole("banner").getByRole("link", { name: "EN, Read in English" });
  await expect(toEnglish).toHaveAttribute("hreflang", "en");
  await toEnglish.click();
  await expect(page).toHaveURL("/en/search?q=hoshi");
  await expect(page.getByRole("heading", { level: 1, name: "Search" })).toBeVisible();
  await expect(page.getByLabel("Anime title")).toHaveValue("hoshi");
  await expect(page.getByText("2 results for “hoshi”")).toBeVisible();

  await page.getByRole("banner").getByRole("link", { name: "IT, Leggi in italiano" }).click();
  await expect(page).toHaveURL("/ricerca?q=hoshi");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
});

test("the detail page in English: labels, dates and the plot without a language note", async ({ page }) => {
  await page.goto("/en/anime/1");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hoshi no Kioku");
  await expect(page.getByText("TV · Fall 2026").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Synopsis" })).toBeVisible();
  // AniList's plots are in English: on English pages they need no note and no lang of their own.
  await expect(page.getByText("(in inglese, da AniList)")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Where to watch" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Details" }).getByText("Episodes", { exact: true })).toBeVisible();

  await page.getByRole("complementary", { name: "Details" }).getByRole("link", { name: "Studio di Prova" }).click();
  await expect(page).toHaveURL(/\/en\/studio\/\d+$/);
  await expect(page.getByRole("heading", { level: 2, name: "Anime, newest first" })).toBeVisible();
});

test("Italian addresses under /en go to their English address", async ({ page }) => {
  await page.goto("/en/lista");
  await expect(page).toHaveURL("/en/my-list");
  await page.goto("/it/statistiche");
  await expect(page).toHaveURL("/statistiche");
});

test("an unknown English address is the English 404 page", async ({ page }) => {
  const response = await page.goto("/en/no-such-page");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page).toHaveTitle("Page not found · Anime Tracker");
  await page.getByRole("link", { name: "Back to Home" }).click();
  await expect(page).toHaveURL("/en");
});

test("login and logout from an English page come back in English", async ({ page }) => {
  await page.context().addCookies([{ name: "e2e-user", value: String(test.info().workerIndex), domain: "localhost", path: "/oauth/authorize" }]);
  await page.goto("/en/my-list");
  await page.getByRole("banner").getByRole("link", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/en\/login\?da=%2Fen%2Fmy-list$/);
  await expect(page.getByRole("heading", { level: 1, name: "Log in with AniList" })).toBeVisible();
  await page.getByRole("link", { name: "Log in with AniList" }).click();

  await expect(page).toHaveURL("/en/my-list");
  await expect(page.getByRole("heading", { level: 1, name: "My list" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Filter by status" })).toBeVisible();
  await expect(page.getByRole("banner").getByText(e2eOAuth.viewer.name)).toBeVisible();

  await page.getByRole("banner").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/en/login?esito=uscito");
  await expect(page.getByText("You've logged out of Anime Tracker.")).toBeVisible();
});
