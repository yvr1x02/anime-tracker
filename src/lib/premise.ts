// M11: "Stessa premessa" in the Detail (SPEC, "Dettaglio"): anime that share the main tags of this one.

type Tag = {
  name: string;
  rank: number | null;
  isMediaSpoiler: boolean | null;
  isGeneralSpoiler: boolean | null;
  isAdult: boolean | null;
} | null;

// A tag ranked under 60% by AniList's users is a detail, not the premise.
const MIN_RANK = 60;
const MAIN_TAGS = 5;
// The query asks for anime with at least one of the first 3; the page keeps those sharing more.
export const QUERY_TAGS = 3;
export const MAX_SHOWN = 6;

/** The tags that describe the premise: no spoilers and no adult tags, the most agreed upon first. */
export function premiseTags(tags: readonly Tag[] | null | undefined): string[] {
  return (tags ?? [])
    .filter((tag): tag is NonNullable<Tag> => Boolean(tag && !tag.isMediaSpoiler && !tag.isGeneralSpoiler && !tag.isAdult))
    .filter((tag) => (tag.rank ?? 0) >= MIN_RANK)
    .sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0))
    .slice(0, MAIN_TAGS)
    .map((tag) => tag.name);
}

/**
 * The anime sharing the most main tags, at least two (one when this anime has only one), as many as `limit`;
 * at equal count AniList's order stays (popularity). Each with the tags in common, in this anime's order.
 */
export function samePremise<T extends { id: number; tags?: readonly Tag[] | null }>(
  tags: readonly string[],
  candidates: readonly (T | null)[] | null | undefined,
  limit = MAX_SHOWN,
): { anime: T; shared: string[] }[] {
  const needed = Math.min(2, tags.length);
  if (needed === 0) return [];
  const seen = new Set<number>();
  return (candidates ?? [])
    .flatMap((anime) => {
      if (!anime || seen.has(anime.id)) return [];
      seen.add(anime.id);
      const own = new Set(premiseTags(anime.tags));
      const shared = tags.filter((tag) => own.has(tag));
      return shared.length >= needed ? [{ anime, shared }] : [];
    })
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.shared.length - a.item.shared.length || a.index - b.index)
    .slice(0, limit)
    .map(({ item }) => item);
}
