import { describe, expect, it } from "vitest";
import { animeOnly, castRows, staffRoles } from "./people";

const named = (id: number, full: string | null, medium: string | null = null) => ({ id, name: { full }, image: { medium } });

describe("castRows", () => {
  it("pairs each character with its first voice actor that has a name, with the role in Italian", () => {
    expect(
      castRows([
        { role: "MAIN", node: named(1, "Aoi", "https://s4.anilist.co/file/a.png"), voiceActors: [named(9, " "), named(10, "Hana Sato")] },
        { role: "SUPPORTING", node: named(2, "Ren"), voiceActors: [] },
      ]),
    ).toEqual([
      { character: { id: 1, name: "Aoi", image: "https://s4.anilist.co/file/a.png" }, role: "Protagonista", voiceActor: { id: 10, name: "Hana Sato", image: null } },
      { character: { id: 2, name: "Ren", image: null }, role: "Secondario", voiceActor: null },
    ]);
  });

  it("drops characters with no name and images from other hosts", () => {
    const rows = castRows([
      { role: null, node: named(1, null), voiceActors: null },
      { role: "BACKGROUND", node: named(2, "Mio", "https://evil.example/x.png"), voiceActors: null },
      null,
    ]);
    expect(rows).toEqual([{ character: { id: 2, name: "Mio", image: null }, role: "Comparsa", voiceActor: null }]);
  });

  it("handles a missing list", () => {
    expect(castRows(undefined)).toEqual([]);
  });
});

describe("animeOnly", () => {
  it("keeps anime that are not adult, each once", () => {
    const media = [
      { id: 1, type: "ANIME" as const, isAdult: false },
      { id: 2, type: "MANGA" as const, isAdult: false },
      { id: 3, type: "ANIME" as const, isAdult: true },
      { id: 4, type: "ANIME" as const, isAdult: null },
      { id: 1, type: "ANIME" as const, isAdult: false },
      null,
    ];
    expect(animeOnly(media).map((item) => item.id)).toEqual([1]);
  });
});

describe("staffRoles", () => {
  it("joins the characters of one anime from several edges and skips manga and adult anime", () => {
    const anime = (id: number, type: "ANIME" | "MANGA" = "ANIME", isAdult = false) => ({ id, type, isAdult });
    const result = staffRoles([
      { characterRole: "MAIN", characters: [{ id: 1, name: { full: "Aoi" } }], node: anime(10) },
      { characterRole: "SUPPORTING", characters: [{ id: 2, name: { full: "Kai" } }, { id: 1, name: { full: "Aoi" } }], node: anime(10) },
      { characterRole: "MAIN", characters: [{ id: 3, name: { full: "Yu" } }], node: anime(11, "MANGA") },
      { characterRole: "MAIN", characters: [{ id: 4, name: { full: "Zed" } }], node: anime(12, "ANIME", true) },
      { characterRole: null, characters: null, node: anime(13) },
    ]);
    expect(result.map(({ anime: item, characters }) => [item.id, characters])).toEqual([
      [10, ["Aoi", "Kai"]],
      [13, []],
    ]);
  });
});
