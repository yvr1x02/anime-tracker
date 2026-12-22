import { expect, test } from "@playwright/test";
import { logIn, resetMyList } from "./session";

// The demo list (e2e/fake-anilist.mjs) has one anime finished with a date: "Senza palinsesto", a 90-minute
// movie scored 8,5 and finished on 3 November 2025. The test user's own finished anime has no end date.

test.beforeEach(async ({ request }) => {
  await resetMyList(request);
});

const slide = (page: import("@playwright/test").Page) => page.getByRole("group", { name: /^\d+ di \d+$/ });

test("the demo Wrapped goes through its slides and ends with the picture to download", async ({ page }) => {
  await page.goto("/statistiche");
  await page.getByRole("link", { name: "Il tuo anno in anime: guarda il Wrapped" }).click();
  await expect(page).toHaveURL("/wrapped");
  await expect(page.getByRole("heading", { level: 1, name: "Il tuo anno in anime" })).toBeVisible();
  await expect(page.getByText(/Modalità demo/)).toBeVisible();

  const carousel = page.getByRole("region", { name: "Wrapped 2025" });
  await expect(slide(page)).toHaveAccessibleName("1 di 5");
  await expect(slide(page).getByRole("heading", { level: 2 })).toHaveText("Il tuo 2025 in anime");
  await expect(slide(page)).toContainText("1 anime finito");
  await expect(carousel.getByRole("button", { name: "Indietro" })).toHaveAttribute("aria-disabled", "true");

  const next = carousel.getByRole("button", { name: "Avanti" });
  await next.click();
  await expect(slide(page)).toHaveAccessibleName("2 di 5");
  await expect(slide(page)).toContainText("2 ore");
  await expect(slide(page)).toContainText("1 episodio");
  await expect(slide(page)).toContainText("E un film");

  await next.click();
  await expect(slide(page).getByRole("heading", { level: 2 })).toHaveText("Il preferito");
  await expect(slide(page).getByRole("link", { name: "Senza palinsesto" })).toHaveAttribute("href", "/anime/4");
  await expect(slide(page)).toContainText("Voto 8,5");

  await next.click();
  await expect(slide(page)).toContainText("novembre: 1 anime finito");

  await next.click();
  await expect(slide(page)).toHaveAccessibleName("5 di 5");
  await expect(slide(page).getByRole("heading", { level: 2 })).toHaveText("Il riepilogo");
  // At the end Avanti does nothing and keeps the focus.
  await next.focus();
  await next.press("Enter");
  await expect(next).toBeFocused();
  await expect(next).toHaveAttribute("aria-disabled", "true");

  const download = page.waitForEvent("download");
  await slide(page).getByRole("button", { name: "Scarica l'immagine" }).click();
  expect((await download).suggestedFilename()).toBe("anime-wrapped-2025.png");
});

test("a year with no data falls back to the newest one", async ({ page }) => {
  await page.goto("/wrapped?anno=1999");
  await expect(page.getByRole("region", { name: "Wrapped 2025" })).toBeVisible();
});

test("the English Wrapped", async ({ page }) => {
  await page.goto("/en/wrapped");
  await expect(page.getByRole("heading", { level: 1, name: "Your year in anime" })).toBeVisible();
  const current = page.getByRole("group", { name: "1 of 5" });
  await expect(current.getByRole("heading", { level: 2 })).toHaveText("Your 2025 in anime");
  await expect(current).toContainText("1 anime finished");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("group", { name: "2 of 5" })).toContainText("2 hours");
});

test("logged in, a finished anime without an end date is not counted, and the page says so", async ({ page }) => {
  await logIn(page, "/wrapped");
  await expect(page.getByText("Nella lista non c'è ancora un anime finito con la data di fine.")).toBeVisible();
  await expect(page.getByText("1 anime completato non ha la data di fine su AniList e non è contato.")).toBeVisible();
});
