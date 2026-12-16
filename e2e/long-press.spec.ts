import { AxeBuilder } from "@axe-core/playwright";
import { type Locator, type Page, expect, test } from "@playwright/test";
import { logIn, resetMyList } from "./session";

// M11, "Tocco prolungato". Studio di Prova (/studio/10) has Serie in corso, not in the test user's list, and
// Hoshi no Kioku, Completato in it (e2e/fake-anilist.mjs).
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

const card = (page: Page, title: string) =>
  page.getByRole("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

/** A finger on the card's title: held for `ms`, moved by `move` pixels, then lifted, with the tap that follows. */
async function press(target: Locator, { ms = 700, move = 0, pointerType = "touch" } = {}) {
  await target.evaluate(
    async (element, { ms, move, pointerType }) => {
      const { x, y } = element.getBoundingClientRect();
      const at = (dx: number) => ({ bubbles: true, cancelable: true, pointerType, isPrimary: true, clientX: x + 5 + dx, clientY: y + 5 });
      element.dispatchEvent(new PointerEvent("pointerdown", at(0)));
      if (move) element.dispatchEvent(new PointerEvent("pointermove", at(move)));
      await new Promise((resolve) => setTimeout(resolve, ms));
      element.dispatchEvent(new PointerEvent("pointerup", at(move)));
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    },
    { ms, move, pointerType },
  );
}

test.describe("logged in", () => {
  test.beforeEach(async ({ page, request }) => {
    await resetMyList(request);
    await logIn(page, "/studio/10");
  });

  test("holding a card opens its quick actions; a status adds it, without opening the detail", async ({ page }) => {
    const serie = card(page, "Serie in corso");
    await expect(serie.getByRole("button", { name: "Serie in corso: nella mia lista" })).toHaveAttribute("aria-pressed", "false");

    await press(serie.getByRole("link", { name: "Serie in corso", exact: true }));
    const actions = page.getByRole("dialog", { name: "Serie in corso" });
    await expect(actions).toBeVisible();
    await expect(page).toHaveURL(/\/studio\/10$/);
    await expect(actions).toContainText("Non è nella tua lista.");
    await expect(actions.getByRole("button", { name: "Elimina dalla lista" })).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .include("dialog[open]")
      .analyze();
    expect(violations).toEqual([]);

    await actions.getByRole("group", { name: "Stato nella lista" }).getByRole("button", { name: "Sto guardando" }).click();
    await expect(actions).toBeHidden();
    const toggle = serie.getByRole("button", { name: "Serie in corso: nella mia lista" });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toBeFocused();
    await expect(page).toHaveURL(/\/studio\/10$/);
  });

  test("for an anime in the list it shows the status, and removal asks first", async ({ page }) => {
    await press(card(page, "Hoshi no Kioku").getByRole("link", { name: "Hoshi no Kioku", exact: true }));
    const actions = page.getByRole("dialog", { name: "Hoshi no Kioku" });
    await expect(actions.getByRole("button", { name: "Completato" })).toHaveAttribute("aria-pressed", "true");

    await actions.getByRole("button", { name: "Elimina dalla lista" }).click();
    await expect(page.getByRole("dialog", { name: /Eliminare «Hoshi no Kioku»/ })).toBeVisible();
    await page.getByRole("button", { name: "Non eliminare" }).click();
    await expect(card(page, "Hoshi no Kioku").getByRole("button", { name: /nella mia lista/ })).toHaveAttribute("aria-pressed", "true");
  });

  test("Chiudi closes them; Apri la scheda opens the detail", async ({ page }) => {
    await press(card(page, "Serie in corso").getByRole("link", { name: "Serie in corso", exact: true }));
    await page.getByRole("dialog", { name: "Serie in corso" }).getByRole("button", { name: "Chiudi" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await press(card(page, "Serie in corso").getByRole("link", { name: "Serie in corso", exact: true }));
    await page.getByRole("dialog", { name: "Serie in corso" }).getByRole("link", { name: "Apri la scheda" }).click();
    await expect(page).toHaveURL(/\/anime\/11$/);
  });
});

test("a short tap opens the detail; a scroll or a mouse held down opens nothing", async ({ page }) => {
  await page.goto("/studio/10");
  const link = card(page, "Hoshi no Kioku").getByRole("link", { name: "Hoshi no Kioku", exact: true });
  await expect(card(page, "Hoshi no Kioku").getByRole("link", { name: /Accedi con AniList/ })).toBeVisible();

  await press(link, { move: 20 });
  await press(link, { pointerType: "mouse" });
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/studio/10");
  await press(card(page, "Hoshi no Kioku").getByRole("link", { name: "Hoshi no Kioku", exact: true }), { ms: 100 });
  await expect(page).toHaveURL(/\/anime\/1$/);
});

test("logged out, holding a card offers the login and the detail", async ({ page }) => {
  await page.goto("/studio/10");
  await expect(card(page, "Serie in corso").getByRole("link", { name: /Accedi con AniList/ })).toBeVisible();

  await press(card(page, "Serie in corso").getByRole("link", { name: "Serie in corso", exact: true }));
  const actions = page.getByRole("dialog", { name: "Serie in corso" });
  await expect(actions).toContainText("Per aggiungerlo alla tua lista serve l'accesso con AniList.");
  await expect(actions.getByRole("link", { name: "Accedi con AniList" })).toHaveAttribute("href", "/accesso?da=%2Fstudio%2F10");
});
