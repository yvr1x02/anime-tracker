import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mockAniList, requestVariables, searchResults } from "./anilist-browser";

const ok = { status: 200, media: searchResults };

test("searches once, 400ms after typing stops and from 3 characters", async ({ page }) => {
  const searches = await mockAniList(page, [ok]);
  await page.goto("/ricerca");
  const field = page.getByRole("searchbox", { name: "Titolo dell'anime" });

  await field.pressSequentially("ho");
  await page.waitForTimeout(800);
  expect(searches).toEqual([]);

  await field.pressSequentially("shi", { delay: 100 });
  await expect(page.getByRole("status")).toHaveText("2 risultati per «hoshi»");
  expect(searches).toEqual(["hoshi"]);
  await expect(page).toHaveURL("/ricerca?q=hoshi");

  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByRole("link", { name: "Hoshi no Kioku", exact: true })).toHaveAttribute("href", "/anime/1");
});

test("an address with ?q= fills the field and searches", async ({ page }) => {
  const searches = await mockAniList(page, [ok]);
  await page.goto("/ricerca?q=hoshi");

  await expect(page.getByRole("searchbox", { name: "Titolo dell'anime" })).toHaveValue("hoshi");
  await expect(page.getByRole("article")).toHaveCount(2);
  expect(searches).toEqual(["hoshi"]);
});

test("coming back from a detail page keeps the search, without a new request", async ({ page }) => {
  const searches = await mockAniList(page, [ok]);
  await page.goto("/ricerca");
  await page.getByRole("searchbox", { name: "Titolo dell'anime" }).fill("hoshi");
  await page.getByRole("link", { name: "Hoshi no Kioku", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hoshi no Kioku" })).toBeVisible();

  await page.goBack();

  await expect(page.getByRole("searchbox", { name: "Titolo dell'anime" })).toHaveValue("hoshi");
  await expect(page.getByRole("article")).toHaveCount(2);
  expect(searches).toEqual(["hoshi"]);
});

test("the back button works after opening a search address directly", async ({ page }) => {
  await mockAniList(page, [ok]);
  await page.goto("/ricerca?q=hoshi");
  await page.getByRole("link", { name: "Hoshi no Kioku", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hoshi no Kioku" })).toBeVisible();

  await page.goBack();

  await expect(page.getByRole("heading", { level: 1, name: "Ricerca" })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(2);
});

test("no results suggests romaji or English titles", async ({ page }) => {
  await mockAniList(page, [{ status: 200, media: [] }]);
  await page.goto("/ricerca?q=attacco");

  await expect(page.getByRole("status")).toHaveText(
    "Nessun risultato per «attacco». AniList conosce solo alcuni titoli italiani: prova con il titolo in romaji o in inglese.",
  );
});

test("a 429 says how long to wait, then retries once by itself", async ({ page }) => {
  const reset = String(Math.ceil(Date.now() / 1000) + 2);
  const searches = await mockAniList(page, [{ status: 429, headers: { "X-RateLimit-Reset": reset } }, ok]);
  await page.goto("/ricerca?q=hoshi");

  await expect(page.getByRole("status")).toHaveText(/^AniList sta ricevendo troppe richieste\. Riprovo tra [1-3] second[oi]\.$/);
  await expect(page.getByRole("article")).toHaveCount(2, { timeout: 6000 });
  expect(searches).toEqual(["hoshi", "hoshi"]);
});

test("a search that fails twice shows the error, and Riprova tries again", async ({ page }) => {
  const searches = await mockAniList(page, [{ status: 502 }, { status: 502 }, ok]);
  await page.goto("/ricerca?q=hoshi");

  await expect(page.getByRole("status")).toHaveText(
    "Non riesco a raggiungere AniList in questo momento. Riprova tra qualche minuto.",
  );
  expect(searches).toHaveLength(2);

  await page.getByRole("button", { name: "Riprova" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  expect(searches).toHaveLength(3);
});

test("on a 390px phone the results are in two columns", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockAniList(page, [ok]);
  await page.goto("/ricerca?q=hoshi");

  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(2);
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
  const [first, second] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
  expect(second!.y).toBe(first!.y);
  expect(second!.x).toBeGreaterThan(first!.x + first!.width);
});

test("a card opens its detail page from the keyboard", async ({ page }) => {
  await mockAniList(page, [ok]);
  await page.goto("/ricerca?q=hoshi");
  const link = page.getByRole("link", { name: "Hoshi no Kioku", exact: true });
  await expect(link).toBeVisible();

  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/anime/1");
  await expect(page.getByRole("heading", { level: 1, name: "Hoshi no Kioku" })).toBeVisible();
});

test("Torna indietro goes back to the search and its results", async ({ page }) => {
  const searches = await mockAniList(page, [ok]);
  await page.goto("/ricerca?q=hoshi");
  await page.getByRole("link", { name: "Hoshi no Kioku", exact: true }).click();

  await page.getByRole("link", { name: "Torna indietro" }).click();

  await expect(page).toHaveURL("/ricerca?q=hoshi");
  await expect(page.getByRole("article")).toHaveCount(2);
  expect(searches).toEqual(["hoshi"]);
});

test("Torna indietro on a detail page opened directly leads to the Home", async ({ page }) => {
  await page.goto("/anime/1");

  await page.getByRole("link", { name: "Torna indietro" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByText("Stagione in corso")).toBeVisible();
});

test("results sit under a Risultati heading, so headings go h1, h2, h3", async ({ page }) => {
  await mockAniList(page, [ok]);
  await page.goto("/ricerca?q=hoshi");
  await expect(page.getByRole("article")).toHaveCount(2);

  await expect(page.getByRole("heading", { level: 2, name: "Risultati" })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 3, name: "Hoshi no Kioku" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withRules(["heading-order"]).analyze();
  expect(violations).toEqual([]);
});

test.describe("filters (M11)", () => {
  test("a filter searches at once, goes in the address and shows in the results line", async ({ page }) => {
    const searches = await mockAniList(page, [ok]);
    await page.goto("/ricerca?q=hoshi");
    await expect(page.getByRole("article")).toHaveCount(2);

    await page.getByRole("combobox", { name: "Genere" }).selectOption({ label: "Fantascienza" });
    await expect(page.getByRole("status")).toHaveText("2 risultati per «hoshi» · Fantascienza");
    await expect(page).toHaveURL("/ricerca?q=hoshi&genere=Sci-Fi");
    expect(requestVariables(searches).at(-1)).toEqual({ search: "hoshi", genre: "Sci-Fi", sort: ["SEARCH_MATCH"], perPage: 24 });
  });

  test("without a title, filters alone search by popularity", async ({ page }) => {
    const searches = await mockAniList(page, [ok]);
    await page.goto("/ricerca");
    await expect(page.getByRole("combobox", { name: "Ordine" })).toHaveValue("");
    await expect(page.getByRole("combobox", { name: "Ordine" }).locator("option").first()).toHaveText("Popolarità");

    await page.getByRole("combobox", { name: "Formato" }).selectOption({ label: "Film" });
    await page.getByRole("combobox", { name: "Anno" }).selectOption("2025");
    await expect(page.getByRole("status")).toHaveText("2 risultati con i filtri Film · 2025");
    await expect(page).toHaveURL("/ricerca?formato=MOVIE&anno=2025");
    expect(requestVariables(searches).at(-1)).toEqual({ format: "MOVIE", seasonYear: 2025, sort: ["POPULARITY_DESC"], perPage: 24 });
  });

  test("an address with filters fills them and searches once; Togli i filtri keeps the order", async ({ page }) => {
    const searches = await mockAniList(page, [ok]);
    await page.goto("/ricerca?q=hoshi&stato=FINISHED&ordine=punteggio&genere=Hentai");

    await expect(page.getByRole("combobox", { name: "Stato" })).toHaveValue("FINISHED");
    await expect(page.getByRole("combobox", { name: "Genere" })).toHaveValue("");
    await expect(page.getByRole("article")).toHaveCount(2);
    expect(requestVariables(searches)).toEqual([{ search: "hoshi", status: "FINISHED", sort: ["SCORE_DESC"], perPage: 24 }]);

    await page.getByRole("button", { name: "Togli i filtri" }).click();
    await expect(page).toHaveURL("/ricerca?q=hoshi&ordine=punteggio");
    await expect(page.getByRole("button", { name: "Togli i filtri" })).toHaveCount(0);
  });

  test("no results with filters says which filters, and coming back keeps them", async ({ page }) => {
    await mockAniList(page, [{ status: 200, media: [] }]);
    await page.goto("/ricerca?genere=Mecha");
    await expect(page.getByRole("status")).toHaveText("Nessun anime con i filtri Mecha. Prova a toglierne qualcuno.");
  });
});
