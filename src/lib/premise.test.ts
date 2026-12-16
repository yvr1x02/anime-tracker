import { describe, expect, it } from "vitest";
import { premiseTags, samePremise } from "./premise";

const tag = (name: string, rank: number, extra: Partial<{ isMediaSpoiler: boolean; isGeneralSpoiler: boolean; isAdult: boolean }> = {}) => ({
  name,
  rank,
  isMediaSpoiler: false,
  isGeneralSpoiler: false,
  isAdult: false,
  ...extra,
});

describe("premiseTags", () => {
  it("keeps the 5 most agreed upon, leaving out spoilers, adult tags and low ranks", () => {
    expect(
      premiseTags([
        tag("Space", 70),
        tag("Time Travel", 95),
        tag("Twist", 99, { isMediaSpoiler: true }),
        tag("Ending", 98, { isGeneralSpoiler: true }),
        tag("Nudity", 97, { isAdult: true }),
        tag("Robots", 59),
        tag("Isekai", 90),
        tag("Amnesia", 80),
        tag("Aliens", 65),
        tag("Ships", 61),
        null,
      ]),
    ).toEqual(["Time Travel", "Isekai", "Amnesia", "Space", "Aliens"]);
  });
});

describe("samePremise", () => {
  const main = ["Time Travel", "Isekai", "Amnesia"];
  const anime = (id: number, ...tags: ReturnType<typeof tag>[]) => ({ id, tags });

  it("keeps those sharing at least two main tags, the most shared first, then AniList's order", () => {
    const result = samePremise(main, [
      anime(1, tag("Time Travel", 80)),
      anime(2, tag("Isekai", 90), tag("Amnesia", 70)),
      anime(3, tag("Time Travel", 80), tag("Isekai", 75), tag("Amnesia", 60)),
      anime(4, tag("Amnesia", 90), tag("Time Travel", 90)),
      anime(5, tag("Isekai", 90), tag("Amnesia", 40)),
      null,
      anime(2, tag("Isekai", 90), tag("Amnesia", 70)),
    ]);
    expect(result.map(({ anime, shared }) => [anime.id, shared])).toEqual([
      [3, ["Time Travel", "Isekai", "Amnesia"]],
      [2, ["Isekai", "Amnesia"]],
      [4, ["Time Travel", "Amnesia"]],
    ]);
  });

  it("with one main tag, one in common is enough; with none, nothing", () => {
    expect(samePremise(["Isekai"], [anime(1, tag("Isekai", 90))]).map(({ anime }) => anime.id)).toEqual([1]);
    expect(samePremise([], [anime(1, tag("Isekai", 90))])).toEqual([]);
  });

  it("shows at most the limit", () => {
    const many = Array.from({ length: 10 }, (_, index) => anime(index + 1, tag("Isekai", 90), tag("Amnesia", 90)));
    expect(samePremise(main, many, 6)).toHaveLength(6);
  });
});
