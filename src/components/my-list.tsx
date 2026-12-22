"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link, useLocalePath } from "@/i18n/link";
import { AnimeCardSkeleton } from "@/components/anime-card";
import { AnimeList } from "@/components/anime-list";
import { AniListRateLimitError } from "@/lib/anilist/client";
import { NotLoggedInError } from "@/lib/auth/errors";
import { cardGrid } from "@/lib/card-grid";
import type { ListEntry } from "@/lib/list";
import { useMyList } from "@/lib/my-list";

/** La mia lista for a logged-in user: read from AniList through our server, kept in memory only. */
export function MyList() {
  return <OwnList path="/lista">{(entries) => <AnimeList entries={entries} editable />}</OwnList>;
}

/**
 * The logged-in user's list with its loading, 429, error and ended-session states, for a page at `path`
 * (where the login link comes back to). `placeholder` replaces the card skeletons while it loads.
 */
export function OwnList({
  path,
  placeholder,
  children,
}: {
  path: string;
  placeholder?: ReactNode;
  children: (entries: ListEntry[]) => ReactNode;
}) {
  const t = useTranslations();
  const list = useMyList();
  const login = `/accesso?da=${encodeURIComponent(useLocalePath()(path))}`;
  const waitSeconds =
    list.fetchStatus === "fetching" && list.failureReason instanceof AniListRateLimitError
      ? list.failureReason.retryAfterSeconds
      : null;

  if (list.error instanceof NotLoggedInError) {
    return (
      <p role="status" className="mt-6 max-w-2xl">
        {t.rich("ownList.expired", {
          login: (chunks) => (
            <Link href={login} className="text-cyan underline underline-offset-2">
              {chunks}
            </Link>
          ),
        })}
      </p>
    );
  }

  if (list.isError) {
    return (
      <>
        <p role="status" className="mt-6">
          {t("errors.unreachable")}
        </p>
        <button type="button" onClick={() => list.refetch()} className="button mt-4">
          {t("common.retry")}
        </button>
      </>
    );
  }

  if (list.isPending) {
    return (
      <div aria-busy="true" className="mt-8">
        <p role="status" className={waitSeconds === null ? "sr-only" : undefined}>
          {waitSeconds === null ? t("common.loading") : t("search.rateLimited", { count: waitSeconds })}
        </p>
        {placeholder ?? (
          <ul aria-hidden="true" className={`${cardGrid} mt-6`}>
            {Array.from({ length: 6 }, (_, index) => (
              <li key={index}>
                <AnimeCardSkeleton />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return children(list.data);
}
