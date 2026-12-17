import { expect, test } from "@playwright/test";

// Data comes from e2e/fake-anilist.mjs.
test("detail page shows the anime from AniList", async ({ page }) => {
  await page.goto("/anime/1");

  await expect(page).toHaveTitle("Hoshi no Kioku · Anime Tracker");
  await expect(page.getByRole("heading", { level: 1, name: "Hoshi no Kioku" })).toBeVisible();
  await expect(page.getByText("Memory of the Stars")).toBeVisible();
  await expect(page.getByText("TV · Autunno 2026", { exact: true })).toBeVisible();

  const info = page.getByRole("complementary", { name: "Scheda" });
  await expect(info.getByText("Concluso")).toBeVisible();
  await expect(info.getByText("Studio di Prova")).toBeVisible();
  // AniList's English genres in Italian; one missing from the table stays in English.
  const genres = page.getByRole("region", { name: "Generi" }).getByRole("listitem");
  await expect(genres).toHaveText(["Avventura", "Fantascienza", "Isekai"]);
  // WCAG 3.1.2: only the untranslated genre is marked as English.
  await expect(genres.and(page.locator('[lang="en"]'))).toHaveText(["Isekai"]);
});

test("description is shown as plain text, with markup removed", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  await page.goto("/anime/1");

  const plot = page.getByRole("region", { name: "Trama" });
  await expect(plot.getByText("(in inglese, da AniList)")).toBeVisible();
  await expect(plot.locator('[lang="en"] p')).toHaveText([
    "Una storia inventata per i test & nient'altro.",
    "Secondo paragrafo con corsivo.",
  ]);
  await expect(plot.locator("script, img, i")).toHaveCount(0);
  // WCAG 3.1.2: the English plot is marked as such on an Italian page.
  await expect(plot.locator('[lang="en"]')).toHaveCount(1);
  await expect(plot.locator('[lang="en"] p')).toHaveCount(2);
  expect(dialogs).toEqual([]);
});

for (const path of ["/anime/2", "/anime/3", "/anime/abc", "/anime/0", "/anime/99999999999"]) {
  test(`unknown, adult or invalid id gives the 404 page: ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Pagina non trovata" })).toBeVisible();
  });
}

test.describe("a long title (docs/DESIGN.md, Dettaglio)", () => {
  // e2e/fake-anilist.mjs, anime 14: a light-novel-length romaji title and a long English one.
  const romaji =
    "Tensei Shita Shisho wa Isekai no Toshokan de Kyou mo Shizuka ni Hon wo Narabete Imasu ga, Naze ka Maou-sama ga Maiban Kashidashi Mado ni Yatte Kuru Ken ni Tsuite";
  const english =
    "The Reincarnated Librarian Quietly Shelves Books in Another World's Library Every Day, but the Demon King Comes to the Lending Desk Every Night";

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    test(`at ${width}×${height} it takes 3 lines, the English one 2, whole in the page, and the cover stays above the fold`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/anime/1");
      const displaySize = await page.locator("h1").evaluate((h1) => getComputedStyle(h1).fontSize);
      await page.goto("/anime/14");

      // Only clamped on screen: the accessible name and the title attribute are the whole title.
      const title = page.getByRole("heading", { level: 1, name: romaji, exact: true });
      await expect(title).toHaveAttribute("title", romaji);
      await expect(title).toHaveText(romaji);
      const subtitle = page.getByText(english, { exact: true });
      await expect(subtitle).toHaveAttribute("title", english);

      const lines = (element: HTMLElement) => {
        const style = getComputedStyle(element);
        return { clamp: style.webkitLineClamp, lines: Math.round(element.clientHeight / parseFloat(style.lineHeight)), fontSize: style.fontSize };
      };
      expect(await title.evaluate(lines)).toEqual({ clamp: "3", lines: 3, fontSize: displaySize });
      expect(await subtitle.evaluate(lines)).toMatchObject({ clamp: "2", lines: 2 });

      const cover = await page.locator(".detail-cover").boundingBox();
      expect(cover!.y + cover!.height).toBeLessThanOrEqual(height);
    });
  }
});

for (const [width, height] of [
  [1280, 800],
  [390, 844],
]) {
  test(`at ${width}×${height} the Detail never scrolls sideways, even while the kanji backdrop slides in`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/anime/1");

    // Sampled while the backdrop still moves (it enters from 8% to the right) and after it has settled.
    const samples = await page.evaluate(async () => {
      const backdrop = document.querySelector(".kanji-backdrop")!;
      const sample = () => ({
        moving: getComputedStyle(backdrop).transform !== "none",
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      });
      const first = sample();
      await new Promise((resolve) => setTimeout(resolve, 800));
      return [first, sample()];
    });

    expect(samples[0].moving).toBe(true);
    for (const { scrollWidth, clientWidth } of samples) expect(scrollWidth).toBe(clientWidth);
  });
}

test.describe("Dove vederlo and the trailer (M11)", () => {
  test("lists AniList's streaming sites, Italian first, each opening in a new tab", async ({ page }) => {
    await page.goto("/anime/1");
    const where = page.getByRole("region", { name: "Dove vederlo" });
    const links = where.getByRole("link");

    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveAccessibleName(/^Crunchyroll · in italiano \(si apre in una nuova scheda\)$/);
    await expect(links.nth(0)).toHaveAttribute("href", "https://streaming.example/it/hoshi");
    await expect(links.nth(1)).toHaveAccessibleName(/^Netflix/);
    await expect(links.nth(2)).toHaveAccessibleName(/^Crunchyroll · in inglese/);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    await expect(where.getByText("Sito ufficiale")).toHaveCount(0);
    await expect(where.getByText("Chiuso")).toHaveCount(0);
  });

  test("says when AniList lists no streaming site, and shows no trailer button without a trailer", async ({ page }) => {
    await page.goto("/anime/4");
    await expect(page.getByRole("region", { name: "Dove vederlo" })).toContainText("AniList non indica piattaforme di streaming");
    await expect(page.getByRole("button", { name: "Guarda il trailer" })).toHaveCount(0);
  });

  test("the trailer loads only when asked, without cookies; closing gives the focus back", async ({ page }) => {
    const requests: string[] = [];
    await page.route(/youtube/, (route) => {
      requests.push(route.request().url());
      return route.fulfill({ status: 200, contentType: "text/html", body: "<title>player</title>" });
    });
    await page.goto("/anime/1");
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(requests).toEqual([]);

    await page.getByRole("button", { name: "Guarda il trailer" }).click();
    const player = page.getByRole("region", { name: "Trailer di Hoshi no Kioku" });
    await expect(player.locator("iframe")).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/Tr41ler-di_Prova\?/);
    await expect(player.getByRole("button", { name: "Chiudi il trailer" })).toBeFocused();
    await expect(player.getByRole("link", { name: /Apri su YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/watch?v=Tr41ler-di_Prova");
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(requests.every((url) => url.startsWith("https://www.youtube-nocookie.com/"))).toBe(true);

    await player.getByRole("button", { name: "Chiudi il trailer" }).click();
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Guarda il trailer" })).toBeFocused();
  });
});

test.describe("Studio e doppiatori (M11)", () => {
  test("the Detail lists the characters with their voice actor, who links to their page", async ({ page }) => {
    await page.goto("/anime/1");
    const cast = page.getByRole("region", { name: "Personaggi e doppiatori" });
    const rows = cast.getByRole("listitem");

    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Aoi Hoshino");
    await expect(rows.nth(0)).toContainText("Protagonista");
    await expect(rows.nth(1)).toContainText("Capitano Ren");
    await expect(rows.nth(1).getByRole("link")).toHaveCount(0);

    await cast.getByRole("link", { name: "Doppiato da Rina Voce" }).click();
    await expect(page).toHaveURL(/\/persona\/601$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rina Voce");
  });

  test("a voice actor's page shows each anime once, with the characters, never manga or adult ones", async ({ page }) => {
    await page.goto("/persona/601");
    await expect(page).toHaveTitle(/Rina Voce/);
    const roles = page.getByRole("region", { name: "Ruoli, dai più recenti" }).getByRole("listitem");

    await expect(roles).toHaveCount(1);
    await expect(roles.first()).toContainText("Hoshi no Kioku");
    await expect(roles.first()).toContainText("Voce di Aoi Hoshino e Aoi bambina");
    await expect(page.getByText("Segreta")).toHaveCount(0);
    await expect(page.getByText("Nel manga")).toHaveCount(0);
  });

  test("the studio in the Detail links to its anime, newest first, never manga or adult ones", async ({ page }) => {
    await page.goto("/anime/1");
    await page.getByRole("link", { name: "Studio di Prova" }).click();
    await expect(page).toHaveURL(/\/studio\/10$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Studio di Prova");

    const anime = page.getByRole("region", { name: "Anime, dai più recenti" }).getByRole("heading", { level: 3 });
    await expect(anime).toHaveText(["Serie in corso", "Hoshi no Kioku"]);
    await expect(page.getByText("Solo per adulti")).toHaveCount(0);
    await expect(page.getByText("Manga di Prova")).toHaveCount(0);
  });

  for (const path of ["/studio/999", "/persona/999", "/studio/abc", "/persona/0"]) {
    test(`${path} is the 404 page`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
    });
  }
});

test.describe("Stessa premessa (M11)", () => {
  test("shows anime sharing at least two main tags, never adult ones, with the tags in common", async ({ page }) => {
    await page.goto("/anime/1");
    const section = page.getByRole("region", { name: "Stessa premessa" });
    const cards = section.getByRole("listitem");

    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Serie in corso");
    await expect(cards.first()).toContainText("In comune: Time Travel, Space");
    await expect(section.getByText("Film lungo")).toHaveCount(0);
    await expect(section.getByText("Solo per adulti")).toHaveCount(0);
    await expect(section.getByText("Twist Ending")).toHaveCount(0);
  });

  test("an anime without tags has no Stessa premessa", async ({ page }) => {
    await page.goto("/anime/4");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Stessa premessa" })).toHaveCount(0);
  });
});
