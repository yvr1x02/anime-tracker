// "Dove vederlo" and the trailer in the Detail (M11, SPEC "Dettaglio"), from AniList's externalLinks and trailer.

export type ExternalLink = {
  id: number;
  url: string | null;
  site: string;
  type: "INFO" | "STREAMING" | "SOCIAL" | null;
  language: string | null;
  color: string | null;
  icon: string | null;
  isDisabled: boolean | null;
};

export type StreamingLink = {
  id: number;
  url: string;
  site: string;
  /** One of LANGUAGES, written by the page with watch.language.*; null when AniList gives none or another. */
  language: (typeof LANGUAGES)[number] | null;
  icon: string | null;
};

export const LANGUAGES = ["Italian", "English", "Japanese", "Spanish", "French", "German", "Portuguese"] as const;
const known = (language: string | null) => LANGUAGES.find((item) => item === language) ?? null;

// Only covers from AniList's image host are allowed by the CSP (ADR-0005).
const ICON_HOST = "https://s4.anilist.co/";

/**
 * Legal streaming sites from AniList: only STREAMING links that are not disabled and have an https address.
 * The page's language first (Italian or English), then those with no language, then the rest; within a group
 * AniList's order. One link per site and language: AniList sometimes lists the same page twice.
 */
export function streamingLinks(
  links: readonly (ExternalLink | null)[] | null | undefined,
  preferred: "Italian" | "English" = "Italian",
): StreamingLink[] {
  const rank = (language: string | null) => (language === preferred ? 0 : language === null ? 1 : 2);
  const seen = new Set<string>();
  return (links ?? [])
    .filter((link): link is ExternalLink & { url: string } => {
      if (!link || link.type !== "STREAMING" || link.isDisabled || !link.url) return false;
      try {
        return new URL(link.url).protocol === "https:";
      } catch {
        return false;
      }
    })
    .map((link, index) => ({ link, index }))
    .sort((a, b) => rank(a.link.language) - rank(b.link.language) || a.index - b.index)
    .filter(({ link }) => {
      const key = `${link.site}|${link.language ?? ""}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(({ link }) => ({
      id: link.id,
      url: link.url,
      site: link.site,
      language: known(link.language),
      icon: link.icon?.startsWith(ICON_HOST) ? link.icon : null,
    }));
}

export type Trailer = { id: string | null; site: string | null } | null | undefined;

export type TrailerVideo = {
  /** Loaded only when the viewer asks for it; nothing goes to the video site before that. */
  embedUrl: string;
  watchUrl: string;
  siteName: string;
};

const VIDEO_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The trailer's player and page, for YouTube (without cookies) and Dailymotion; null for anything else. */
export function trailerVideo(trailer: Trailer): TrailerVideo | null {
  if (!trailer?.id || !VIDEO_ID.test(trailer.id)) return null;
  if (trailer.site === "youtube") {
    return {
      embedUrl: `https://www.youtube-nocookie.com/embed/${trailer.id}?autoplay=1&playsinline=1&rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${trailer.id}`,
      siteName: "YouTube",
    };
  }
  if (trailer.site === "dailymotion") {
    return {
      embedUrl: `https://www.dailymotion.com/embed/video/${trailer.id}?autoplay=1`,
      watchUrl: `https://www.dailymotion.com/video/${trailer.id}`,
      siteName: "Dailymotion",
    };
  }
  return null;
}
