import { describe, expect, it } from "vitest";
import { type ExternalLink, streamingLinks, trailerVideo } from "./watch";

const link = (overrides: Partial<ExternalLink>): ExternalLink => ({
  id: 1,
  url: "https://www.crunchyroll.com/series/x",
  site: "Crunchyroll",
  type: "STREAMING",
  language: null,
  color: null,
  icon: null,
  isDisabled: false,
  ...overrides,
});

describe("streamingLinks", () => {
  it("keeps only enabled streaming links with an https address", () => {
    expect(
      streamingLinks([
        link({ id: 1 }),
        link({ id: 2, type: "INFO", site: "Official Site" }),
        link({ id: 3, type: "SOCIAL", site: "Twitter" }),
        link({ id: 4, site: "Netflix", isDisabled: true }),
        link({ id: 5, site: "Old", url: "http://example.com" }),
        link({ id: 6, site: "Broken", url: "not a url" }),
        link({ id: 7, site: "Nothing", url: null }),
        null,
      ]).map((item) => item.id),
    ).toEqual([1]);
  });

  it("puts Italian first, then no language, then the others, keeping AniList's order inside each group", () => {
    const result = streamingLinks([
      link({ id: 1, site: "Crunchyroll", language: "English" }),
      link({ id: 2, site: "Netflix" }),
      link({ id: 3, site: "Crunchyroll", language: "Italian" }),
      link({ id: 4, site: "Prime Video", language: "Japanese" }),
      link({ id: 5, site: "Disney Plus" }),
    ]);
    expect(result.map((item) => item.id)).toEqual([3, 2, 5, 1, 4]);
    expect(result.map((item) => item.language)).toEqual(["Italian", null, null, "English", "Japanese"]);
  });

  it("puts English first on English pages", () => {
    const result = streamingLinks([link({ id: 1, site: "A", language: "Italian" }), link({ id: 2, site: "B", language: "English" })], "English");
    expect(result.map((item) => item.language)).toEqual(["English", "Italian"]);
  });

  it("drops a repeated site in the same language", () => {
    expect(streamingLinks([link({ id: 1 }), link({ id: 2, url: "https://www.crunchyroll.com/it/series/x" })]).map((item) => item.id)).toEqual([1]);
  });

  it("keeps only icons from AniList's image host", () => {
    const [first, second] = streamingLinks([
      link({ id: 1, icon: "https://s4.anilist.co/file/anilistcdn/link/icon/5-AWN2pVlluCOO.png" }),
      link({ id: 2, site: "Netflix", icon: "https://evil.example/icon.png" }),
    ]);
    expect(first.icon).toMatch(/^https:\/\/s4\.anilist\.co\//);
    expect(second.icon).toBeNull();
  });

  it("gives no language label for a language it does not know", () => {
    expect(streamingLinks([link({ language: "Klingon" })])[0].language).toBeNull();
  });

  it("handles a missing list", () => {
    expect(streamingLinks(null)).toEqual([]);
    expect(streamingLinks(undefined)).toEqual([]);
  });
});

describe("trailerVideo", () => {
  it("plays YouTube from youtube-nocookie.com and links the page on youtube.com", () => {
    expect(trailerVideo({ id: "dQw4w9WgXcQ", site: "youtube" })).toEqual({
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0",
      watchUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      siteName: "YouTube",
    });
  });

  it("plays Dailymotion", () => {
    expect(trailerVideo({ id: "x7tgad0", site: "dailymotion" })?.embedUrl).toBe("https://www.dailymotion.com/embed/video/x7tgad0?autoplay=1");
  });

  it("refuses other sites, missing ids and ids that could change the address", () => {
    expect(trailerVideo({ id: "abc", site: "vimeo" })).toBeNull();
    expect(trailerVideo({ id: null, site: "youtube" })).toBeNull();
    expect(trailerVideo({ id: "a/../b", site: "youtube" })).toBeNull();
    expect(trailerVideo({ id: "a?x=1", site: "youtube" })).toBeNull();
    expect(trailerVideo(null)).toBeNull();
  });
});
