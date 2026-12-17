import { describe, expect, it } from "vitest";
import { i18nFor } from "@/i18n/testing";
import { episodesLabel, formatSeasonLine, genreLabel, genreLang } from "./anime-labels";

const { t } = i18nFor("it");
const { t: tEn } = i18nFor("en");

describe("genreLabel", () => {
  it.each([
    ["Action", "Azione"],
    ["Sci-Fi", "Fantascienza"],
    ["Slice of Life", "Vita quotidiana"],
  ])("translates %s", (genre, label) => {
    expect(genreLabel(t, genre)).toBe(label);
  });

  it("keeps AniList's names in English", () => {
    expect(genreLabel(tEn, "Slice of Life")).toBe("Slice of Life");
  });

  it.each(["Isekai", "constructor", "toString", ""])("keeps a genre missing from the table: %j", (genre) => {
    expect(genreLabel(t, genre)).toBe(genre);
  });
});

describe("genreLang", () => {
  // Fantasy keeps its English spelling but is in the table: Italian uses the word as is.
  it.each(["Action", "Fantasy"])("leaves %s in the page's language", (genre) => {
    expect(genreLang(genre, "it")).toBeUndefined();
  });

  it.each(["Isekai", "constructor"])("marks %s, missing from the table, as English", (genre) => {
    expect(genreLang(genre, "it")).toBe("en");
  });

  it("marks nothing on English pages", () => {
    expect(genreLang("Isekai", "en")).toBeUndefined();
  });
});

describe("labels in both languages", () => {
  it("writes the season line and the episodes", () => {
    expect(formatSeasonLine(t, "TV", "FALL", 2026)).toBe("TV · Autunno 2026");
    expect(formatSeasonLine(tEn, "TV", "FALL", 2026)).toBe("TV · Fall 2026");
    expect(episodesLabel(t, 1)).toBe("1 episodio");
    expect(episodesLabel(tEn, 12)).toBe("12 episodes");
  });
});
