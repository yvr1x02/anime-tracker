import { type Locale, defaultLocale } from "./locales";

// The page folders in src/app/[locale]/ are the Italian addresses; English translates the first segment.
// The same table drives the proxy's rewrites (routing.ts), so links and pages always agree.
export const englishSegments = {
  lista: "my-list",
  calendario: "calendar",
  statistiche: "stats",
  ricerca: "search",
  accesso: "login",
  persona: "person",
} as const satisfies Record<string, string>;

const italianSegments = Object.fromEntries(Object.entries(englishSegments).map(([it, en]) => [en, it])) as Record<string, string>;

/**
 * The address of an app page in a language: "/lista?voto=8" is "/en/my-list?voto=8" in English. Takes the
 * Italian (internal) address; anything that is not an app page (an API, another site) comes back unchanged.
 */
export function localePath(locale: Locale, path: string): string {
  if (locale === defaultLocale || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/api/")) return path;
  const [, first, tail] = /^\/([^/?#]*)(.*)$/.exec(path)!;
  if (first === "") return `/en${tail}`;
  return `/en/${englishSegments[first as keyof typeof englishSegments] ?? first}${tail}`;
}

/** The language and Italian (internal) address of a browser address: the reverse of localePath. */
export function parsePath(path: string): { locale: Locale; internal: string } {
  const match = /^\/en(?=$|[/?#])(.*)$/.exec(path);
  if (!match) return { locale: defaultLocale, internal: path };
  const rest = match[1].startsWith("/") ? match[1] : `/${match[1]}`;
  const [, first, tail] = /^\/([^/?#]*)(.*)$/.exec(rest)!;
  return { locale: "en", internal: `/${italianSegments[first] ?? first}${tail}` };
}
