import { intlLocale } from "@/i18n/locales";
import type { I18n } from "@/i18n/translate";
import { genreLabel } from "./anime-labels";
import type { ListEntry } from "./list";

// M12, the Wrapped (SPEC, "Wrapped"): one year of the list, computed in the page from the list already read.
// Nothing is asked of AniList and nothing is kept (ADR-0004).

type WrappedEntry = Pick<ListEntry, "status" | "progress" | "score" | "completedAt"> & {
  media: Pick<ListEntry["media"], "id" | "title" | "episodes" | "duration" | "format" | "genres" | "studios" | "coverImage">;
};

export type Wrapped<T extends WrappedEntry = WrappedEntry> = {
  year: number;
  /** The anime finished that year, in the order they were finished. */
  finished: T[];
  episodes: number;
  minutes: number;
  /** Mean of the scores set on the anime finished that year; null when none has one. */
  averageScore: number | null;
  /** The highest score of the year, the latest finished on a tie; null without scores. */
  favourite: T | null;
  /** At most 3 genres by number of anime, ties in alphabetical order of the page's language. */
  genres: { name: string; count: number }[];
  studio: { name: string; count: number } | null;
  /** The month (1–12) with the most anime finished, the earliest on a tie. */
  busiestMonth: { month: number; count: number } | null;
  /** Movies among the anime finished. */
  movies: number;
};

/**
 * Completed (and rewatching) entries count in the year AniList gives as their end date. A finished entry
 * without one can't be placed in a year: the page says how many there are.
 */
const isFinished = (entry: WrappedEntry) => entry.status === "COMPLETED" || entry.status === "REPEATING";

export function finishedWithoutDate(entries: readonly WrappedEntry[]): number {
  return entries.filter((entry) => isFinished(entry) && !entry.completedAt?.year).length;
}

/** The years that have at least one anime finished, newest first. */
export function wrappedYears(entries: readonly WrappedEntry[]): number[] {
  const years = new Set<number>();
  for (const entry of entries) if (isFinished(entry) && entry.completedAt?.year) years.add(entry.completedAt.year);
  return [...years].sort((a, b) => b - a);
}

/** ?anno= of the page: one of the years with data, else the newest; null when no year has any. */
export function pickYear(years: readonly number[], asked: string | null): number | null {
  const year = asked && /^\d{4}$/.test(asked) ? Number(asked) : NaN;
  return years.includes(year) ? year : (years[0] ?? null);
}

const order = (entry: WrappedEntry) => {
  const { month, day } = entry.completedAt ?? {};
  return (month ?? 13) * 100 + (day ?? 32);
};

export function wrappedYear<T extends WrappedEntry>(entries: readonly T[], year: number, { t, locale }: I18n): Wrapped<T> {
  const finished = entries
    .filter((entry) => isFinished(entry) && entry.completedAt?.year === year)
    .sort((a, b) => order(a) - order(b));
  const collator = new Intl.Collator(intlLocale[locale]);

  let episodes = 0;
  let minutes = 0;
  for (const entry of finished) {
    // A completed entry has seen them all; AniList's progress says so, the total covers an entry without it.
    const seen = entry.progress || entry.media.episodes || 0;
    episodes += seen;
    minutes += seen * (entry.media.duration ?? 0);
  }

  const scored = finished.filter((entry) => (entry.score ?? 0) > 0);
  const favourite = scored.reduce<T | null>((best, entry) => (!best || entry.score! >= best.score! ? entry : best), null);

  const count = (names: string[], label: (name: string) => string) => {
    const counts = new Map<string, number>();
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts]
      .map(([name, value]) => ({ name, count: value }))
      .sort((a, b) => b.count - a.count || collator.compare(label(a.name), label(b.name)));
  };
  const genres = count(
    finished.flatMap((entry) => [...new Set((entry.media.genres ?? []).filter((genre) => genre !== null))]),
    (genre) => genreLabel(t, genre),
  ).slice(0, 3);
  // Animation studios only, as in Statistiche: AniList's main studios also include publishers.
  const studios = count(
    finished.flatMap((entry) => [
      ...new Set((entry.media.studios?.nodes ?? []).flatMap((studio) => (studio?.isAnimationStudio ? [studio.name] : []))),
    ]),
    (name) => name,
  );

  const months = Array<number>(12).fill(0);
  for (const entry of finished) if (entry.completedAt?.month) months[entry.completedAt.month - 1]++;
  const most = Math.max(...months);

  return {
    year,
    finished,
    episodes,
    minutes,
    averageScore: scored.length ? scored.reduce((sum, entry) => sum + entry.score!, 0) / scored.length : null,
    favourite,
    genres,
    studio: studios[0] ?? null,
    busiestMonth: most > 0 ? { month: months.indexOf(most) + 1, count: most } : null,
    movies: finished.filter((entry) => entry.media.format === "MOVIE").length,
  };
}

/** "marzo", "March": a month's name in the page's language. */
export function monthName(month: number, locale: I18n["locale"]): string {
  return new Intl.DateTimeFormat(intlLocale[locale], { month: "long", timeZone: "UTC" }).format(Date.UTC(2000, month - 1, 1));
}
