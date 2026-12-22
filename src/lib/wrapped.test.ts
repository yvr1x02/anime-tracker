import { describe, expect, it } from "vitest";
import type { MediaFormat, MediaListStatus } from "@/gql/graphql";
import { i18nFor } from "@/i18n/testing";
import { finishedWithoutDate, monthName, pickYear, wrappedYear, wrappedYears } from "./wrapped";

type Options = {
  status?: MediaListStatus;
  date?: [number, number | null, number | null] | null;
  progress?: number;
  score?: number;
  episodes?: number | null;
  duration?: number | null;
  format?: MediaFormat;
  genres?: string[];
  studios?: { id: number; name: string; isAnimationStudio: boolean }[];
};

let nextId = 1;
const entry = ({
  status = "COMPLETED",
  date = [2026, 3, 10],
  progress = 12,
  score = 0,
  episodes = 12,
  duration = 24,
  format = "TV",
  genres = [],
  studios = [],
}: Options = {}) => {
  const id = nextId++;
  return {
    status,
    progress,
    score,
    completedAt: date ? { year: date[0], month: date[1], day: date[2] } : { year: null, month: null, day: null },
    media: {
      id,
      title: { romaji: `Anime ${id}`, english: null, native: null },
      coverImage: null,
      episodes,
      duration,
      format,
      genres,
      studios: { nodes: studios },
    },
  };
};

const it_ = i18nFor("it");

describe("wrappedYears and pickYear", () => {
  it("lists the years with anime finished, newest first, and only finished entries", () => {
    const entries = [
      entry({ date: [2025, 5, 1] }),
      entry({ date: [2026, 1, 1] }),
      entry({ status: "REPEATING", date: [2024, 2, 2] }),
      entry({ status: "DROPPED", date: [2023, 1, 1] }),
      entry({ date: null }),
    ];
    expect(wrappedYears(entries)).toEqual([2026, 2025, 2024]);
    expect(finishedWithoutDate(entries)).toBe(1);
  });

  it.each([
    ["2025", 2025],
    ["2023", 2026],
    ["abc", 2026],
    [null, 2026],
  ])("?anno=%s gives %s", (asked, year) => {
    expect(pickYear([2026, 2025], asked)).toBe(year);
  });

  it("has no year without data", () => {
    expect(pickYear([], "2026")).toBeNull();
  });
});

describe("wrappedYear", () => {
  it("counts only that year's anime, in the order they were finished", () => {
    const march = entry({ date: [2026, 3, 10] });
    const january = entry({ date: [2026, 1, 20] });
    const other = entry({ date: [2025, 12, 31] });
    const wrapped = wrappedYear([march, other, january], 2026, it_);
    expect(wrapped.finished).toEqual([january, march]);
  });

  it("adds up episodes and time, using the total when the progress is missing", () => {
    const wrapped = wrappedYear(
      [entry({ progress: 12, duration: 24 }), entry({ progress: 0, episodes: 1, duration: 110, format: "MOVIE" }), entry({ progress: 3, duration: null })],
      2026,
      it_,
    );
    expect(wrapped.episodes).toBe(16);
    expect(wrapped.minutes).toBe(12 * 24 + 110);
    expect(wrapped.movies).toBe(1);
  });

  it("averages the scores set, and the favourite is the highest, the latest finished on a tie", () => {
    const first = entry({ score: 9, date: [2026, 2, 1] });
    const last = entry({ score: 9, date: [2026, 8, 1] });
    const wrapped = wrappedYear([last, entry({ score: 7 }), entry({ score: 0 }), first], 2026, it_);
    expect(wrapped.averageScore).toBeCloseTo((9 + 9 + 7) / 3);
    expect(wrapped.favourite).toBe(last);
  });

  it("has no average and no favourite without scores", () => {
    const wrapped = wrappedYear([entry()], 2026, it_);
    expect(wrapped).toMatchObject({ averageScore: null, favourite: null });
  });

  it("ranks 3 genres, ties by the name the page shows, and the first animation studio", () => {
    const madhouse = { id: 1, name: "Madhouse", isAnimationStudio: true };
    const publisher = { id: 2, name: "Shueisha", isAnimationStudio: false };
    const wrapped = wrappedYear(
      [
        entry({ genres: ["Music", "Mystery", "Drama"], studios: [madhouse, publisher] }),
        entry({ genres: ["Music", "Mystery", "Action"], studios: [madhouse, publisher] }),
        entry({ genres: ["Drama", "Drama"], studios: [publisher] }),
      ],
      2026,
      it_,
    );
    // Drammatico, Mistero, Musica: alphabetical in Italian once the counts tie.
    expect(wrapped.genres).toEqual([
      { name: "Drama", count: 2 },
      { name: "Mystery", count: 2 },
      { name: "Music", count: 2 },
    ]);
    expect(wrapped.studio).toEqual({ name: "Madhouse", count: 2 });
  });

  it("finds the busiest month, the earliest on a tie", () => {
    const wrapped = wrappedYear(
      [entry({ date: [2026, 5, 1] }), entry({ date: [2026, 2, 1] }), entry({ date: [2026, 5, 9] }), entry({ date: [2026, 2, 3] }), entry({ date: [2026, null, null] })],
      2026,
      it_,
    );
    expect(wrapped.busiestMonth).toEqual({ month: 2, count: 2 });
    expect(wrapped.finished).toHaveLength(5);
  });

  it("is empty for a year without anime", () => {
    const wrapped = wrappedYear([entry()], 2020, it_);
    expect(wrapped).toMatchObject({ finished: [], episodes: 0, minutes: 0, genres: [], studio: null, busiestMonth: null });
  });
});

describe("monthName", () => {
  it("names the month in the page's language", () => {
    expect(monthName(3, "it")).toBe("marzo");
    expect(monthName(3, "en")).toBe("March");
  });
});
