import type { MediaFormat, MediaListStatus, MediaSeason, MediaStatus } from "@/gql/graphql";
import type { Translate } from "@/i18n/translate";

// ADR-0006: every label is in messages/{it,en}.json; these functions only pick the key.

export const formatLabel = (t: Translate, format: MediaFormat) => t(`format.${format}`);
export const seasonLabel = (t: Translate, season: MediaSeason) => t(`season.${season}`);
export const statusLabel = (t: Translate, status: MediaStatus) => t(`status.${status}`);

/** SPEC, "Stati": AniList's list statuses, in the order the filters show them. */
export const LIST_STATUSES = ["CURRENT", "PLANNING", "COMPLETED", "PAUSED", "DROPPED", "REPEATING"] as const satisfies readonly MediaListStatus[];
export const listStatusLabel = (t: Translate, status: MediaListStatus) => t(`listStatus.${status}`);

type Title = { romaji: string | null; english: string | null; native: string | null } | null;

/** The title shown everywhere: romaji first, as AniList's own pages do. */
export function animeTitle(title: Title, t?: Translate): string {
  return title?.romaji ?? title?.english ?? title?.native ?? (t ? t("anime.untitled") : "—");
}

/** "Autunno 2026", or just the year when the season is unknown. */
export function seasonText(t: Translate, season: MediaSeason | null, year: number | null): string | undefined {
  return season && year ? `${seasonLabel(t, season)} ${year}` : year?.toString();
}

/** "TV · Autunno 2026": the label above the title in cards and in the detail header. */
export function formatSeasonLine(t: Translate, format: MediaFormat | null, season: MediaSeason | null, year: number | null): string {
  return [format && formatLabel(t, format), seasonText(t, season, year)].filter(Boolean).join(" · ");
}

export function episodesLabel(t: Translate, episodes: number): string {
  return t("anime.episodes", { count: episodes });
}

// AniList's GenreCollection on 2026-11-20, each with its key in the messages. A Map, so names like
// "constructor" can't hit Object's prototype.
const genreKeys = new Map([
  ["Action", "action"],
  ["Adventure", "adventure"],
  ["Comedy", "comedy"],
  ["Drama", "drama"],
  ["Ecchi", "ecchi"],
  ["Fantasy", "fantasy"],
  ["Hentai", "hentai"],
  ["Horror", "horror"],
  ["Mahou Shoujo", "mahouShoujo"],
  ["Mecha", "mecha"],
  ["Music", "music"],
  ["Mystery", "mystery"],
  ["Psychological", "psychological"],
  ["Romance", "romance"],
  ["Sci-Fi", "sciFi"],
  ["Slice of Life", "sliceOfLife"],
  ["Sports", "sports"],
  ["Supernatural", "supernatural"],
  ["Thriller", "thriller"],
]);

/** A genre in the page's language; a genre AniList adds later keeps its English name. */
export function genreLabel(t: Translate, genre: string): string {
  const key = genreKeys.get(genre);
  return key ? t(`genre.${key}`) : genre;
}

/** "en" for a genre missing from the table, shown in English, so screen readers switch voice (WCAG 3.1.2). */
export function genreLang(genre: string, locale: string): "en" | undefined {
  return locale !== "en" && !genreKeys.has(genre) ? "en" : undefined;
}
