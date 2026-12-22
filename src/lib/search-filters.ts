import type { MediaFormat, MediaSort, MediaStatus } from "@/gql/graphql";
import type { Translate } from "@/i18n/translate";
import { formatLabel, genreLabel, statusLabel } from "@/lib/anime-labels";

// M11: the Ricerca's filters (SPEC, "Ricerca"). They live in the address, so a filtered search can be shared
// and survives going back from a detail page; nothing is stored in the browser (ADR-0004).

// AniList's GenreCollection without Hentai: the app never shows adult anime.
export const GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Ecchi",
  "Fantasy",
  "Horror",
  "Mahou Shoujo",
  "Mecha",
  "Music",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
] as const;

export const FORMATS = ["TV", "TV_SHORT", "MOVIE", "SPECIAL", "OVA", "ONA", "MUSIC"] as const satisfies readonly MediaFormat[];
export const STATUSES = ["RELEASING", "FINISHED", "NOT_YET_RELEASED", "HIATUS", "CANCELLED"] as const satisfies readonly MediaStatus[];

// "" is the default: by relevance with a title, by popularity without one.
// Their labels are search.sort.* in the messages.
export const SORTS = {
  popolarita: { sort: "POPULARITY_DESC" },
  punteggio: { sort: "SCORE_DESC" },
  recenti: { sort: "START_DATE_DESC" },
} as const satisfies Record<string, { sort: MediaSort }>;

export const FIRST_YEAR = 1940;
/** The last year offered: AniList already lists anime announced for next year. */
export function lastYear(now = new Date()) {
  return now.getFullYear() + 1;
}

export type SearchFilters = {
  genre?: (typeof GENRES)[number];
  format?: (typeof FORMATS)[number];
  status?: (typeof STATUSES)[number];
  year?: number;
  order?: keyof typeof SORTS;
};

// The address's names, in Italian like the routes (CLAUDE.md, "Lingua").
export const PARAM = { genre: "genere", format: "formato", status: "stato", year: "anno", order: "ordine" } as const;

const pick = <T extends string>(allowed: readonly T[], value: string | null): T | undefined =>
  allowed.find((item) => item === value);

/** The filters in an address; a value the page doesn't offer is ignored, as ?voto= in La mia lista. */
export function parseFilters(params: URLSearchParams, now = new Date()): SearchFilters {
  const rawYear = params.get(PARAM.year);
  const year = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : undefined;
  const filters: SearchFilters = {
    genre: pick(GENRES, params.get(PARAM.genre)),
    format: pick(FORMATS, params.get(PARAM.format)),
    status: pick(STATUSES, params.get(PARAM.status)),
    year: year !== undefined && year >= FIRST_YEAR && year <= lastYear(now) ? year : undefined,
    order: pick(Object.keys(SORTS) as (keyof typeof SORTS)[], params.get(PARAM.order)),
  };
  return withoutEmpty(filters);
}

function withoutEmpty(filters: SearchFilters): SearchFilters {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined)) as SearchFilters;
}

export function hasFilters(filters: SearchFilters) {
  return Object.keys(withoutEmpty(filters)).some((key) => key !== "order");
}

/** "/ricerca?q=…&genere=…": the address of a search, with only what is set. */
export function searchAddress(term: string, filters: SearchFilters) {
  const params = new URLSearchParams();
  if (term) params.set("q", term);
  for (const [key, value] of Object.entries(withoutEmpty(filters))) params.set(PARAM[key as keyof SearchFilters], String(value));
  const query = params.toString();
  return query ? `/ricerca?${query}` : "/ricerca";
}

/** The variables of SearchAnime: only what is set, so AniList applies no empty filter. */
export function searchVariables(term: string, filters: SearchFilters) {
  const { genre, format, status, year, order } = filters;
  return {
    ...(term && { search: term }),
    ...(genre && { genre }),
    ...(format && { format }),
    ...(status && { status }),
    ...(year && { seasonYear: year }),
    sort: [order ? SORTS[order].sort : term ? "SEARCH_MATCH" : "POPULARITY_DESC"] as MediaSort[],
  };
}

/** "Azione · Film · 2024": the filters in words, for the results line and the empty message. */
export function describeFilters(t: Translate, { genre, format, status, year }: SearchFilters) {
  return [genre && genreLabel(t, genre), format && formatLabel(t, format), status && statusLabel(t, status), year?.toString()]
    .filter(Boolean)
    .join(" · ");
}
