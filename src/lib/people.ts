// M11: characters and voice actors in the Detail, and the anime of a studio or a voice actor.

type Named = { id: number; name: { full: string | null } | null; image: { medium: string | null } | null } | null;

export type CharacterEdge = {
  role: "MAIN" | "SUPPORTING" | "BACKGROUND" | null;
  node: Named;
  voiceActors: Named[] | null;
} | null;

export type Person = { id: number; name: string; image: string | null };
export type CastRow = { character: Person; role: string | null; voiceActor: Person | null };

export const roleLabel = { MAIN: "Protagonista", SUPPORTING: "Secondario", BACKGROUND: "Comparsa" } as const;

// Only images from AniList's host are allowed by the CSP (ADR-0005).
const IMAGE_HOST = "https://s4.anilist.co/";

function person(named: Named): Person | null {
  const name = named?.name?.full?.trim();
  if (!named || !name) return null;
  const image = named.image?.medium ?? null;
  return { id: named.id, name, image: image?.startsWith(IMAGE_HOST) ? image : null };
}

/** The Detail's "Personaggi e doppiatori": characters with a name, each with its first Japanese voice actor. */
export function castRows(edges: readonly CharacterEdge[] | null | undefined): CastRow[] {
  return (edges ?? []).flatMap((edge) => {
    const character = person(edge?.node ?? null);
    if (!character) return [];
    const voiceActor = (edge?.voiceActors ?? []).map(person).find((actor) => actor !== null) ?? null;
    return [{ character, role: edge?.role ? roleLabel[edge.role] : null, voiceActor }];
  });
}

type Media = { id: number; type: "ANIME" | "MANGA" | null; isAdult: boolean | null };

/**
 * A studio's or a voice actor's works, as the rest of the app shows them (SPEC): anime only, never adult ones,
 * each once (AniList can list the same anime twice for a voice actor with two roles in it).
 */
export function animeOnly<T extends Media>(media: readonly (T | null)[] | null | undefined): T[] {
  const seen = new Set<number>();
  return (media ?? []).filter((item): item is T => {
    if (!item || item.type !== "ANIME" || item.isAdult !== false || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

type RoleEdge<T> = {
  characterRole: "MAIN" | "SUPPORTING" | "BACKGROUND" | null;
  characters: ({ id: number; name: { full: string | null } | null } | null)[] | null;
  node: T | null;
} | null;

/** A voice actor's anime with the characters they voice in each, joined when one anime comes in several edges. */
export function staffRoles<T extends Media>(edges: readonly RoleEdge<T>[] | null | undefined): { anime: T; characters: string[] }[] {
  const byId = new Map<number, { anime: T; characters: string[] }>();
  for (const edge of edges ?? []) {
    const [anime] = animeOnly([edge?.node ?? null]);
    if (!anime) continue;
    const entry = byId.get(anime.id) ?? { anime, characters: [] };
    for (const character of edge?.characters ?? []) {
      const name = character?.name?.full?.trim();
      if (name && !entry.characters.includes(name)) entry.characters.push(name);
    }
    byId.set(anime.id, entry);
  }
  return [...byId.values()];
}
