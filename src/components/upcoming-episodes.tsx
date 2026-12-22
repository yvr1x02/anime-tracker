"use client";

import { useI18n } from "@/i18n/use-i18n";
import {
  type AiringEpisode,
  MAX_UPCOMING,
  formatAiringDate,
  formatAiringDistance,
  formatNextAiring,
  toISO,
  upcomingEpisodes,
} from "@/lib/airing";
import { useNow } from "@/lib/use-now";

type Schedule = readonly (AiringEpisode | null)[] | null | undefined;

const row = "grid grid-cols-[5rem_1fr_auto] items-baseline gap-4 border-b border-border py-3 tabular-nums";

/** "Prossimi episodi" in the detail page, in the viewer's time zone (docs/DESIGN.md). */
export function UpcomingEpisodes({ schedule }: { schedule: Schedule }) {
  const { t, locale } = useI18n();
  const now = useNow();
  const episodes = now === null ? [] : upcomingEpisodes(schedule, now);
  const waiting = now === null && (schedule?.length ?? 0) > 0;

  return (
    <section aria-labelledby="prossimi-episodi">
      <h2 id="prossimi-episodi" className="text-h2">
        {t("upcoming.heading")}
      </h2>
      {waiting ? (
        // Same height as the real rows until the browser knows its clock and time zone.
        <div aria-busy="true" className="mt-4">
          <p className="text-small text-ink-muted">{t("common.loading")}</p>
          <ol aria-hidden="true">
            {Array.from({ length: Math.min(schedule?.length ?? 0, MAX_UPCOMING) }, (_, index) => (
              <li key={index} className={row}>
                <span className="h-4 rounded-control bg-raised" />
                <span className="h-4 rounded-control bg-raised" />
              </li>
            ))}
          </ol>
        </div>
      ) : episodes.length === 0 ? (
        <p className="mt-4 text-ink-muted">{t("upcoming.none")}</p>
      ) : (
        <>
          <p className="mt-4 text-small text-ink-muted">
            {t("upcoming.timeZone", { zone: Intl.DateTimeFormat().resolvedOptions().timeZone })}
          </p>
          <ol className="mt-2">
            {episodes.map(({ episode, airingAt }, index) => (
              <li key={episode} className={`${row} ${index === 0 ? "text-cyan" : ""}`}>
                <span className="font-semibold">
                  {index === 0 && <span className="sr-only">{t("upcoming.next")}</span>}
                  {t("card.episodeShort", { episode })}
                </span>
                <time dateTime={toISO(airingAt)}>{formatAiringDate(airingAt, locale)}</time>
                <span className="text-small text-ink-muted">{formatAiringDistance(airingAt, now!, locale)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

/** "Ep. 7 · gio 16:30" (with the date beyond 6 days) in cyan, for the detail header; nothing when no episode is scheduled. */
export function NextEpisode({ schedule }: { schedule: Schedule }) {
  const { t, locale } = useI18n();
  const now = useNow();
  const next = now === null ? undefined : upcomingEpisodes(schedule, now)[0];
  if (!next) return null;

  return (
    <p className="mt-2 text-small text-cyan tabular-nums">
      <span className="sr-only">{t("card.nextEpisode")}</span>
      {t("card.episodeShort", { episode: next.episode })} · <time dateTime={toISO(next.airingAt)}>{formatNextAiring(next.airingAt, now!, locale)}</time>
    </p>
  );
}
