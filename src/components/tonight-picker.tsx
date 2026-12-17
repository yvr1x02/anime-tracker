"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Link, useLocalePath } from "@/i18n/link";
import { flushSync } from "react-dom";
import { AnimeCard } from "@/components/anime-card";
import { AniListError } from "@/lib/anilist/client";
import { NotLoggedInError } from "@/lib/auth/errors";
import { useViewer } from "@/lib/auth/use-viewer";
import { animeTitle } from "@/lib/anime-labels";
import { cardGrid } from "@/lib/card-grid";
import { useDemoList, useMyList } from "@/lib/my-list";
import { TIME_OPTIONS, type TimeOption, timeLabel, tonightCandidates, tonightPages } from "@/lib/tonight";
import { useNow } from "@/lib/use-now";

type T = ReturnType<typeof useTranslations>;

/**
 * "Cosa guardo stasera?" (SPEC): pick how much time there is, get up to 3 suggestions from the list with
 * their reasons, and more with Altre proposte. Logged in it uses the session's list (no extra request);
 * without login, the demo profile's list, asked for only once a time is picked.
 */
export function TonightPicker() {
  const t = useTranslations();
  const homeLogin = `/accesso?da=${encodeURIComponent(useLocalePath()("/"))}`;
  const viewer = useViewer();
  const loggedIn = viewer === undefined ? undefined : viewer !== null;
  const [time, setTime] = useState<TimeOption | null>(null);
  const [page, setPage] = useState(0);
  // True after "Ricomincia dalle prime", so the live region says the first ones are back.
  const [restarted, setRestarted] = useState(false);
  // M11: "Pesca a caso" shows one candidate, picked at random among all those for the time (its list entry id).
  const [picked, setPicked] = useState<number | null>(null);
  // The button pressed goes away with the view it was in: focus moves to its counterpart, never to the page.
  // A new time (goTo) instead keeps the focus on its own button.
  function pickEntry(entryId: number | null) {
    flushSync(() => setPicked(entryId));
    document.getElementById(entryId !== null ? "stasera-pesca-ancora" : "stasera-pesca")?.focus();
  }
  const mine = useMyList(loggedIn === true);
  const demo = useDemoList(loggedIn === false && time !== null);
  const now = useNow();

  function choose(option: TimeOption) {
    setTime(option);
    goTo(0);
  }

  function goTo(next: number, restart = false) {
    setPage(next);
    setRestarted(restart);
    setPicked(null);
  }

  const view =
    time && loggedIn !== undefined
      ? resultsView({
          t,
          homeLogin,
          time,
          page,
          restarted,
          goTo,
          choose,
          picked,
          pick: pickEntry,
          now,
          source: loggedIn ? { kind: "mine", query: mine } : { kind: "demo", query: demo },
        })
      : null;

  return (
    <section aria-labelledby="stasera" className="mt-6">
      {/* Question and times share a line from 1024px: the season's first row must stay within 800px. */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id="stasera" className="text-h2">
          {t("tonight.heading")}
        </h2>
        <div role="group" aria-label={t("tonight.howMuchTime")} className="filter-row min-w-0 lg:mx-0 lg:px-0">
          {TIME_OPTIONS.map((option) => (
            <button
              key={option.minutes}
              type="button"
              aria-pressed={time === option}
              onClick={() => choose(option)}
              className="button shrink-0 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-accent"
            >
              {timeLabel(t, option)}
            </button>
          ))}
        </div>
      </div>
      {view?.before}
      {/* The visible message is the live region itself, there from the first render (one inserted with its text is
          often not announced): seen, announced, and read once. */}
      <p role="status" className={view?.statusClass}>
        {view?.status}
        {view?.extra && <> {view.extra}</>}
      </p>
      {view?.content}
    </section>
  );
}

type Source =
  | { kind: "mine"; query: ReturnType<typeof useMyList> }
  | { kind: "demo"; query: ReturnType<typeof useDemoList> };

/**
 * What follows a time choice: the status, shown and announced by the live region (with `extra` in the same
 * sentence), and what is shown before and after it.
 */
function resultsView({
  t,
  homeLogin,
  time,
  page,
  restarted,
  goTo,
  choose,
  picked,
  pick,
  now,
  source,
}: {
  t: T;
  homeLogin: string;
  time: TimeOption;
  page: number;
  restarted: boolean;
  goTo: (page: number, restart?: boolean) => void;
  choose: (option: TimeOption) => void;
  picked: number | null;
  pick: (entryId: number | null) => void;
  now: number | null;
  source: Source;
}): { status: string; statusClass: string; extra?: ReactNode; before?: ReactNode; content?: ReactNode } {
  const { query } = source;
  const login = (chunks: ReactNode) => (
    <Link href={homeLogin} className="text-cyan underline underline-offset-2">
      {chunks}
    </Link>
  );
  const message = (status: string, extra?: ReactNode) => ({ status, statusClass: "mt-4", extra });

  if (query.error instanceof NotLoggedInError) {
    return message(t("tonight.expired"), t.rich("tonight.loginForProposals", { login }));
  }
  if (source.kind === "demo" && query.error instanceof AniListError && query.error.status === 404) {
    return message(t("tonight.demoUnavailable"), t.rich("tonight.loginWithAniList", { login }));
  }
  if (query.isError) {
    const status = t("errors.unreachable");
    return {
      status,
      statusClass: "mt-4",
      content: (
        <button type="button" onClick={() => query.refetch()} className="button mt-3">
          {t("common.retry")}
        </button>
      ),
    };
  }
  if (query.isPending || now === null) return { status: t("tonight.searching"), statusClass: "mt-4 text-ink-muted" };

  const entries = source.kind === "mine" ? source.query.data! : source.query.data!.entries;
  const demoNotice =
    source.kind === "demo" ? (
      <p className="mt-4 text-small text-ink-muted">
        {t.rich("tonight.demoNotice", { name: source.query.data!.userName, login })}
      </p>
    ) : null;
  // The status follows the demo notice, or the times when there is none.
  const afterNotice = demoNotice ? "mt-3" : "mt-4";
  const candidates = tonightCandidates(t, entries, time, now);
  const pages = tonightPages(candidates);
  const forTime = t(`tonight.forTime.m${time.minutes}`);

  if (pages.length === 0) {
    const next = TIME_OPTIONS[TIME_OPTIONS.indexOf(time) + 1];
    const status =
      entries.length === 0
        ? t("tonight.emptyList")
        : t(`tonight.nothingFits.m${time.minutes}`);
    return {
      status,
      statusClass: afterNotice,
      before: demoNotice,
      content: (
        <p className="mt-3 flex flex-wrap items-center gap-3">
          {entries.length > 0 && next && (
            <button type="button" onClick={() => choose(next)} className="button">
              {t(`tonight.tryWith.m${next.minutes}`)}
            </button>
          )}
          <Link href="/ricerca" className="text-cyan underline underline-offset-2">
            {t("tonight.searchAnime")}
          </Link>
        </p>
      ),
    };
  }

  // Another candidate than the one shown, so "Pesca ancora" always changes something when it can.
  const pickAtRandom = () => {
    const others = candidates.filter(({ entry }) => entry.id !== picked);
    const pool = others.length > 0 ? others : candidates;
    pick(pool[Math.floor(Math.random() * pool.length)].entry.id);
  };
  const lucky = picked === null ? undefined : candidates.find(({ entry }) => entry.id === picked);

  if (lucky) {
    return {
      status: t("tonight.picked", { forTime, title: animeTitle(lucky.entry.media.title, t) }),
      statusClass: `${afterNotice} text-small text-ink-muted`,
      before: demoNotice,
      content: (
        <div id="stasera-proposte">
          <ul className={`${cardGrid} mt-3`}>
            <li>
              <AnimeCard anime={lucky.entry.media} transitionScope="stasera">
                <p className="text-small font-medium text-cyan tabular-nums">{lucky.reason}</p>
                {lucky.since && <p className="text-small text-ink-muted">{lucky.since}</p>}
              </AnimeCard>
            </li>
          </ul>
          <p className="mt-4 flex flex-wrap gap-3">
            {candidates.length > 1 && (
              <button id="stasera-pesca-ancora" type="button" onClick={pickAtRandom} className="button">
                {t("tonight.pickAgain")}
              </button>
            )}
            <button type="button" onClick={() => pick(null)} className="button">
              {t("tonight.backToProposals")}
            </button>
          </p>
        </div>
      ),
    };
  }

  const shown = Math.min(page, pages.length - 1);
  const current = pages[shown];
  const last = shown >= pages.length - 1;
  const status = t(shown > 0 ? "tonight.more" : restarted ? "tonight.again" : "tonight.proposals", { count: current.length, forTime });

  return {
    status,
    statusClass: `${afterNotice} text-small text-ink-muted`,
    before: demoNotice,
    content: (
      // The id shows the season grid's heading (globals.css), to tell the two grids apart.
      <div id="stasera-proposte">
        <ul className={`${cardGrid} mt-3`}>
          {current.map((suggestion) => (
            <li key={suggestion.entry.id}>
              <AnimeCard anime={suggestion.entry.media} transitionScope="stasera">
                <p className="text-small font-medium text-cyan tabular-nums">{suggestion.reason}</p>
                {suggestion.since && <p className="text-small text-ink-muted">{suggestion.since}</p>}
              </AnimeCard>
            </li>
          ))}
        </ul>
        {/* After the last page the same button starts over, so focus stays on it. With one page it has no use. */}
        <p className="mt-4 flex flex-wrap gap-3">
          {pages.length > 1 && (
            <button type="button" onClick={() => (last ? goTo(0, true) : goTo(shown + 1))} className="button">
              {last ? t("tonight.restart") : t("tonight.moreButton")}
            </button>
          )}
          {candidates.length > 1 && (
            <button id="stasera-pesca" type="button" onClick={pickAtRandom} className="button">
              {t("tonight.pick")}
            </button>
          )}
        </p>
      </div>
    ),
  };
}
