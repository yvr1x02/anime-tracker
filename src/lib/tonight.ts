import { airedEpisodes, episodesBehind } from "./backlog";
import type { Translate } from "@/i18n/translate";
import type { ListEntry } from "./list";

export type TimeOption = { minutes: 30 | 60 | 120 | 180 };

/** The time choices of "Cosa guardo stasera?" (SPEC): the whole evening is 180 minutes. */
export const TIME_OPTIONS: readonly TimeOption[] = [{ minutes: 30 }, { minutes: 60 }, { minutes: 120 }, { minutes: 180 }];

/** "30 minuti", "Serata intera": the time's button. */
export const timeLabel = (t: Translate, time: TimeOption) => t(`tonight.time.m${time.minutes}`);

/**
 * Kinds in priority order (SPEC): 1 finish it tonight, 2 catch up with an airing anime, 3 a finished series
 * to catch up on, 4 something in Da vedere that fits entirely, 5 something in Da vedere to start.
 */
export type Kind = 1 | 2 | 3 | 4 | 5;

export type Suggestion = {
  entry: ListEntry;
  kind: Kind;
  episodes: number;
  minutes: number;
  reason: string;
  /** "È nella tua lista da 5 mesi", for Da vedere titles. */
  since: string | null;
};

export const PAGE_SIZE = 3;

/** "24 minuti", "1 ora", "1 ora e 12 minuti", "2 ore e 30 minuti". */
export function formatMinutes(t: Translate, total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return t("duration.minutes", { count: minutes });
  if (minutes === 0) return t("duration.hours", { count: hours });
  return t("duration.hoursMinutes", { hours, minutes });
}

const DAY_MS = 24 * 3600 * 1000;
const MONTH_MS = 30.44 * DAY_MS;

/** "È nella tua lista da 5 mesi"; null when AniList gives no date. */
export function inListSince(t: Translate, createdAt: number | null, nowMs: number): string | null {
  if (!createdAt) return null;
  const months = Math.floor((nowMs - createdAt * 1000) / MONTH_MS);
  return months < 1 ? t("tonight.sinceLessThanMonth") : t("tonight.since", { count: months });
}

/** Every candidate for the time given, in the full order: kind, then the kind's own tie-break. */
export function tonightCandidates(t: Translate, entries: ListEntry[], time: TimeOption, nowMs: number): Suggestion[] {
  const limit = time.minutes;
  const candidates: Suggestion[] = [];

  for (const entry of entries) {
    const { media } = entry;
    const duration = media.duration;
    const aired = airedEpisodes(media, nowMs);
    if (!duration || duration <= 0 || !aired) continue;
    const fit = Math.floor(limit / duration);
    const progress = entry.progress ?? 0;
    const push = (kind: Kind, episodes: number, reason: string, since: string | null = null) =>
      candidates.push({ entry, kind, episodes, minutes: episodes * duration, reason, since });

    if (entry.status === "CURRENT" || entry.status === "REPEATING") {
      const behind = episodesBehind(entry, nowMs);
      if (behind === 0 || fit === 0) continue;
      const remaining = media.episodes ? media.episodes - progress : null;
      const allOut = remaining !== null && behind === remaining;
      if (allOut && behind <= fit) {
        push(1, behind, t("tonight.reason.finish", { count: behind, time: formatMinutes(t, behind * duration) }));
      } else if (media.status === "RELEASING") {
        const tonight = Math.min(behind, fit);
        const minutes = formatMinutes(t, tonight * duration);
        push(
          2,
          tonight,
          tonight === behind
            ? t("tonight.reason.catchUpAll", { count: behind, time: minutes })
            : t("tonight.reason.catchUpSome", { count: behind, tonight, time: minutes }),
        );
      } else {
        const tonight = Math.min(behind, fit);
        push(3, tonight, t("tonight.reason.leftSome", { count: behind, tonight, time: formatMinutes(t, tonight * duration) }));
      }
    } else if (entry.status === "PLANNING") {
      const since = inListSince(t, entry.createdAt, nowMs);
      const total = media.episodes;
      if (total && aired === total && total * duration <= limit) {
        const minutes = formatMinutes(t, total * duration);
        const fits = t(`tonight.fits.m${time.minutes}`);
        const reason =
          total === 1
            ? t(media.format === "MOVIE" ? "tonight.reason.movie" : "tonight.reason.oneEpisode", { time: minutes, fits })
            : t("tonight.reason.allEpisodes", { count: total, time: minutes, fits });
        push(4, total, reason, since);
      } else if (fit > 0) {
        const tonight = Math.min(aired, fit);
        push(5, tonight, t("tonight.reason.start", { count: tonight, time: formatMinutes(t, tonight * duration) }), since);
      }
    }
  }

  const title = (s: Suggestion) => s.entry.media.title?.romaji ?? "";
  return candidates.sort(
    (a, b) =>
      a.kind - b.kind ||
      // 1–3: the most recently touched first; 4–5: the one in the list for longest first.
      (a.kind <= 3
        ? (b.entry.updatedAt ?? 0) - (a.entry.updatedAt ?? 0)
        : (a.entry.createdAt ?? Infinity) - (b.entry.createdAt ?? Infinity)) ||
      title(a).localeCompare(title(b)),
  );
}

/**
 * Pages of suggestions: the first holds the best of each kind, in priority order, then the next candidates
 * up to 3, shown in the full order; "Altre proposte" walks the rest, 3 at a time, in the full order.
 */
export function tonightPages(candidates: Suggestion[]): Suggestion[][] {
  const first: Suggestion[] = [];
  for (const kind of [1, 2, 3, 4, 5] as const) {
    const best = candidates.find((candidate) => candidate.kind === kind);
    if (best && first.length < PAGE_SIZE) first.push(best);
  }
  for (const candidate of candidates) {
    if (first.length >= PAGE_SIZE) break;
    if (!first.includes(candidate)) first.push(candidate);
  }
  // Shown in the full order, so a filler of a higher kind does not come after a lower one.
  first.sort((a, b) => candidates.indexOf(a) - candidates.indexOf(b));
  const rest = candidates.filter((candidate) => !first.includes(candidate));
  const pages = first.length > 0 ? [first] : [];
  for (let start = 0; start < rest.length; start += PAGE_SIZE) pages.push(rest.slice(start, start + PAGE_SIZE));
  return pages;
}
