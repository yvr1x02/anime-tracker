"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, type ReactNode, useEffect, useState } from "react";
import { CoverImage } from "@/components/cover-image";
import { Link, useLocalePath } from "@/i18n/link";
import { intlLocale } from "@/i18n/locales";
import { useI18n } from "@/i18n/use-i18n";
import { DataFreshness } from "@/components/data-freshness";
import { toISO } from "@/lib/airing";
import { AniListError } from "@/lib/anilist/client";
import { animeTitle } from "@/lib/anime-labels";
import { NotLoggedInError } from "@/lib/auth/errors";
import { useViewer } from "@/lib/auth/use-viewer";
import { calendarListIds } from "@/lib/list";
import { useDemoList, useMyList } from "@/lib/my-list";
import type { ScheduledEpisode } from "@/lib/schedule";
import { useNow } from "@/lib/use-now";
import {
  MAX_WEEKS_AHEAD,
  addDays,
  currentMonday,
  fullDayLabel,
  groupByDay,
  localDate,
  tabLabel,
  weekRangeLabel,
} from "@/lib/week";

const weeksBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / (7 * 24 * 3600 * 1000));
type T = ReturnType<typeof useTranslations>;

/** ?giorno= changes in place: no history entry per day (DESIGN, "Calendario"); useSearchParams follows it. */
function showDay(date: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("giorno", date);
  window.history.replaceState(null, "", url);
}

type Props = {
  monday: string;
  /** Whether ?giorno= was given; without it the server used the UTC week. */
  asked: boolean;
  episodes: ScheduledEpisode[];
  fetchedAt: string | null;
  maxAgeSeconds: number;
};

/**
 * The week one day at a time, Monday to Sunday in the viewer's time zone (docs/DESIGN.md, "Calendario"): a tab
 * per day with its count, then the chosen day's episodes. It opens on today, or on Monday in later weeks.
 * Days and times exist only in the browser.
 */
export function WeekCalendar({ monday, asked, episodes, fetchedAt, maxAgeSeconds }: Props) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const localize = useLocalePath();
  const calendarLogin = `/accesso?da=${encodeURIComponent(localize("/calendario"))}`;
  const askedDay = useSearchParams().get("giorno");
  const now = useNow();
  const viewer = useViewer();
  const loggedIn = viewer === undefined ? undefined : viewer !== null;
  const [onlyMine, setOnlyMine] = useState(false);
  // The list is read only once the filter is on: the session's own list, or the demo list without login.
  const mine = useMyList(onlyMine && loggedIn === true);
  const demo = useDemoList(onlyMine && loggedIn === false);
  const filter = onlyMine && loggedIn !== undefined ? listFilter(t, calendarLogin, loggedIn ? mine : demo, loggedIn) : null;
  const shown = filter?.ids ? episodes.filter((episode) => filter.ids!.has(episode.media.id)) : episodes;
  const thisMonday = now === null ? null : currentMonday(now);
  const today = now === null ? null : localDate(now);
  const ahead = thisMonday === null ? 0 : weeksBetween(thisMonday, monday);
  // The server's guess (UTC) or the asked day doesn't fit this viewer: go to today.
  const misplaced = thisMonday !== null && ((!asked && monday !== thisMonday) || ahead < 0 || ahead > MAX_WEEKS_AHEAD);

  useEffect(() => {
    if (misplaced && today) router.replace(localize(`/calendario?giorno=${today}`));
  }, [misplaced, today, router, localize]);

  const days = groupByDay(shown, monday);
  const chosen = days.find(({ date }) => date === askedDay) ?? days.find(({ date }) => date === today) ?? days[0];

  /** APG tabs, automatic activation: arrows move and choose at once, wrapping; Home and End go to the ends. */
  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const index = days.indexOf(chosen);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: days.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const date = days[(next + days.length) % days.length].date;
    showDay(date);
    document.getElementById(`tab-${date}`)?.focus();
  }

  return (
    <>
      <p className="mt-2 text-h3 text-ink-muted">{weekRangeLabel(monday, locale)}</p>
      <p className="mt-2 min-h-[1.5em] text-small text-ink-muted">
        {now !== null &&
          t("calendar.timeZone", { zone: Intl.DateTimeFormat().resolvedOptions().timeZone })}
      </p>

      <div role="group" aria-label={t("calendar.which")} className="filter-row mt-4">
        {[
          { mine: false, label: t("calendar.all") },
          { mine: true, label: t("calendar.onlyMine") },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={onlyMine === option.mine}
            onClick={() => setOnlyMine(option.mine)}
            className="button shrink-0 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-accent"
          >
            {option.label}
          </button>
        ))}
      </div>
      {filter?.notice}
      {/* One live region from the first render, saying what the filter left. A problem is shown in it too, so it
          is seen, announced, and read once. */}
      <p role="status" className={filter?.shown ? "mt-4" : "sr-only"}>
        {filter?.status ?? ""}
        {filter?.extra && <> {filter.extra}</>}
      </p>
      {filter?.action}

      {now === null || misplaced || (filter && !filter.ids) ? (
        filter?.shown ? null : <WaitingWeek />
      ) : (
        <>
          <div role="tablist" aria-label={t("calendar.days")} onKeyDown={onTabKey} className="day-tabs mt-6">
            {days.map(({ date, episodes: list }) => {
              const { weekday, day } = tabLabel(date, locale);
              const selected = date === chosen.date;
              return (
                <button
                  key={date}
                  id={`tab-${date}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="giorno-scelto"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => showDay(date)}
                  className={`day-tab ${date === today ? "day-tab-today" : ""}`}
                >
                  {/* Short on screen; the full name for screen readers, so no aria-label. */}
                  <span aria-hidden="true" className="text-label uppercase">
                    {weekday}
                  </span>
                  <span aria-hidden="true" className="text-h3 tabular-nums">
                    {day}
                  </span>
                  <span aria-hidden="true" className="day-tab-count text-small tabular-nums">
                    {t("calendar.episodesShort", { count: list.length })}
                  </span>
                  <span className="sr-only">
                    {fullDayLabel(date, locale)}
                    {date === today && t("calendar.today")}, {t("calendar.episodes", { count: list.length })}
                  </span>
                </button>
              );
            })}
          </div>
          <DayPanel
            date={chosen.date}
            episodes={chosen.episodes}
            now={now}
            isToday={chosen.date === today}
            whose={onlyMine ? (loggedIn ? "yours" : "demo") : null}
          />
        </>
      )}

      <nav aria-label={t("calendar.weeks")} className="mt-8 flex flex-wrap gap-3">
        {ahead > 0 && (
          <Link href="/calendario" className="button inline-flex items-center">
            {t("calendar.thisWeek")}
          </Link>
        )}
        {ahead < MAX_WEEKS_AHEAD && (
          <Link href={`/calendario?giorno=${addDays(monday, 7)}`} className="button inline-flex items-center">
            {t("calendar.nextWeek")} <span aria-hidden="true">&nbsp;→</span>
          </Link>
        )}
      </nav>
      <div className="mt-6">
        <DataFreshness fetchedAt={fetchedAt} maxAgeSeconds={maxAgeSeconds} />
      </div>
    </>
  );
}

/** The chosen day's episodes; today with aired ones muted and the Adesso mark before the first to come. */
function DayPanel({
  date,
  episodes,
  now,
  isToday,
  whose,
}: {
  date: string;
  episodes: ScheduledEpisode[];
  now: number;
  isToday: boolean;
  /** Whose list the filter keeps, when it is on. */
  whose: "yours" | "demo" | null;
}) {
  const { t, locale } = useI18n();
  const firstUpcoming = episodes.findIndex((episode) => episode.airingAt * 1000 > now);
  return (
    // APG: a panel with nothing focusable in it is a tab stop itself.
    <section role="tabpanel" id="giorno-scelto" aria-labelledby={`tab-${date}`} tabIndex={episodes.length ? undefined : 0} className="mt-6">
      <h2 className="text-h2">{fullDayLabel(date, locale)}</h2>
      {episodes.length === 0 ? (
        <p className="mt-4 text-ink-muted">{t(whose === "yours" ? "calendar.noEpisodesYours" : whose === "demo" ? "calendar.noEpisodesDemo" : "calendar.noEpisodes")}</p>
      ) : (
        <ol className="calendar-day mt-4">
          {episodes.map((episode, index) => (
            <EpisodeRow
              key={episode.id}
              episode={episode}
              aired={episode.airingAt * 1000 <= now}
              nowMark={isToday && index === firstUpcoming && firstUpcoming > 0}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function EpisodeRow({ episode, aired, nowMark }: { episode: ScheduledEpisode; aired: boolean; nowMark: boolean }) {
  const { t, locale } = useI18n();
  const title = animeTitle(episode.media.title, t);
  const time = new Intl.DateTimeFormat(intlLocale[locale], { hour: "2-digit", minute: "2-digit" });
  return (
    <>
      {/* Visual only: "già uscito" already tells screen readers which side of now an episode is. */}
      {nowMark && (
        <li aria-hidden="true" className="now-mark">
          {t("calendar.now")}
        </li>
      )}
      <li>
        <Link href={`/anime/${episode.media.id}`} className={`calendar-row ${aired ? "text-ink-muted" : ""}`}>
          <CoverImage
            cover={{ medium: episode.media.coverImage?.medium ?? null, large: episode.media.coverImage?.large ?? null, extraLarge: null }}
            title={title}
            sizes="(min-width: 1024px) 7.5rem, 6rem"
            className="border-2 border-ink text-h2"
          />
          <span className="flex min-w-0 flex-col gap-1">
            <time dateTime={toISO(episode.airingAt)} className="text-h3 tabular-nums">
              {time.format(episode.airingAt * 1000)}
            </time>
            <span>
              {aired && <span className="sr-only">{t("calendar.aired")}</span>}
              <span className="line-clamp-2 font-medium">{title}</span>{" "}
              <span className={`text-small tabular-nums ${aired ? "" : "text-ink-muted"}`}>{t("card.episodeShort", { episode: episode.episode })}</span>
            </span>
          </span>
        </Link>
      </li>
    </>
  );
}

/** Same rough shape as the tabs and rows, until the browser knows its date and time zone. */
function WaitingWeek() {
  const { t } = useI18n();
  return (
    <div aria-busy="true" className="mt-6">
      <p className="sr-only">{t("common.loading")}</p>
      <div aria-hidden="true">
        <div className="day-tabs">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="h-16 rounded-control bg-raised" />
          ))}
        </div>
        <div className="mt-6 h-9 w-64 max-w-full rounded-control bg-raised" />
        <div className="calendar-day mt-4">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-40 rounded-panel bg-raised" />
          ))}
        </div>
      </div>
    </div>
  );
}

type ListQuery = ReturnType<typeof useMyList> | ReturnType<typeof useDemoList>;

/**
 * "Solo la mia lista": the ids to keep once the list is there, or what to say meanwhile (loading, ended
 * session, demo list missing, AniList down). Without login it is the demo list, with its notice.
 */
function listFilter(
  t: T,
  loginHref: string,
  query: ListQuery,
  loggedIn: boolean,
): { ids?: Set<number>; status: string; shown?: boolean; extra?: ReactNode; action?: ReactNode; notice?: ReactNode } {
  const login = (chunks: ReactNode) => (
    <Link href={loginHref} className="text-cyan underline underline-offset-2">
      {chunks}
    </Link>
  );
  if (query.error instanceof NotLoggedInError) {
    return { status: t("calendar.expired"), shown: true, extra: t.rich("calendar.loginAgain", { login }) };
  }
  if (!loggedIn && query.error instanceof AniListError && query.error.status === 404) {
    return {
      status: t("calendar.demoUnavailable"),
      shown: true,
      extra: t.rich("calendar.loginWithAniList", { login }),
    };
  }
  if (query.isError) {
    return {
      status: t("errors.unreachable"),
      shown: true,
      action: (
        <button type="button" onClick={() => query.refetch()} className="button mt-3">
          {t("common.retry")}
        </button>
      ),
    };
  }
  if (query.isPending) return { status: t("calendar.reading") };

  const data = query.data;
  const entries = Array.isArray(data) ? data : data.entries;
  const ids = calendarListIds(entries);
  const notice =
    !loggedIn && !Array.isArray(data) ? (
      <p className="mt-3 text-small text-ink-muted">
        {t.rich("calendar.demoNotice", { name: data.userName, login })}
      </p>
    ) : null;
  return { ids, notice, status: loggedIn ? t("calendar.onlyYours") : t("calendar.onlyDemo") };
}
