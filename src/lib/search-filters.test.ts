import { describe, expect, it } from "vitest";
import { i18nFor } from "@/i18n/testing";
import { describeFilters, hasFilters, parseFilters, searchAddress, searchVariables } from "./search-filters";

const now = new Date("2026-12-16T12:00:00Z");
const params = (query: string) => new URLSearchParams(query);

describe("parseFilters", () => {
  it("reads the filters the page offers", () => {
    expect(parseFilters(params("genere=Slice+of+Life&formato=MOVIE&stato=RELEASING&anno=2024&ordine=punteggio"), now)).toEqual({
      genre: "Slice of Life",
      format: "MOVIE",
      status: "RELEASING",
      year: 2024,
      order: "punteggio",
    });
  });

  it("ignores values the page doesn't offer, adult genres included", () => {
    expect(parseFilters(params("genere=Hentai&formato=MANGA&stato=x&anno=1800&ordine=constructor"), now)).toEqual({});
    expect(parseFilters(params("anno=2028"), now)).toEqual({});
    expect(parseFilters(params("anno=2027"), now)).toEqual({ year: 2027 });
    expect(parseFilters(params("anno=20x4"), now)).toEqual({});
  });
});

describe("searchVariables", () => {
  it("sends only what is set, by relevance with a title", () => {
    expect(searchVariables("hoshi", {})).toEqual({ search: "hoshi", sort: ["SEARCH_MATCH"] });
  });

  it("without a title, by popularity", () => {
    expect(searchVariables("", { genre: "Action", year: 2024 })).toEqual({ genre: "Action", seasonYear: 2024, sort: ["POPULARITY_DESC"] });
  });

  it("follows the chosen order", () => {
    expect(searchVariables("hoshi", { order: "recenti", format: "TV", status: "FINISHED" })).toEqual({
      search: "hoshi",
      format: "TV",
      status: "FINISHED",
      sort: ["START_DATE_DESC"],
    });
  });
});

describe("addresses and words", () => {
  it("builds a shareable address with only what is set", () => {
    expect(searchAddress("", {})).toBe("/ricerca");
    expect(searchAddress("hoshi", { genre: "Slice of Life", year: 2024 })).toBe("/ricerca?q=hoshi&genere=Slice+of+Life&anno=2024");
  });

  it("an order alone is not a filter", () => {
    expect(hasFilters({ order: "punteggio" })).toBe(false);
    expect(hasFilters({ format: "OVA" })).toBe(true);
  });

  it("describes the filters in Italian", () => {
    expect(describeFilters(i18nFor("it").t, { genre: "Sci-Fi", format: "MOVIE", status: "RELEASING", year: 2024 })).toBe("Fantascienza · Film · In corso · 2024");
  });
});
