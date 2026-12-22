import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cache } from "react";
import { Link } from "@/i18n/link";
import { BackLink } from "@/components/back-link";
import { CastList } from "@/components/cast-list";
import { CoverImage } from "@/components/cover-image";
import { DetailCover, DetailTitle } from "@/components/cover-transition";
import { DataFreshness } from "@/components/data-freshness";
import { KanjiBackdrop } from "@/components/kanji-backdrop";
import { DetailListAction } from "@/components/list-actions";
import { TrailerPlayer } from "@/components/trailer-player";
import { SamePremise } from "@/components/same-premise";
import { NextEpisode, UpcomingEpisodes } from "@/components/upcoming-episodes";
import { WhereToWatch } from "@/components/where-to-watch";
import { AniListError } from "@/lib/anilist/client";
import { AnimeDetailQuery, SamePremiseQuery } from "@/lib/anilist/queries";
import { requestAniListCached } from "@/lib/anilist/server";
import {
  animeTitle,
  episodesLabel,
  formatLabel,
  formatSeasonLine,
  genreLabel,
  genreLang,
  seasonText,
  statusLabel,
} from "@/lib/anime-labels";
import { coverTintProps } from "@/lib/cover-tint";
import { descriptionToParagraphs } from "@/lib/description";
import { pageContainer } from "@/lib/page-container";
import { castRows } from "@/lib/people";
import { premiseTags, QUERY_TAGS, samePremise } from "@/lib/premise";
import { streamingLinks, trailerVideo } from "@/lib/watch";

// ADR-0003: detail data is cached for one hour.
const REVALIDATE_SECONDS = 3600;
const MAX_GRAPHQL_INT = 2_147_483_647;

// Empty list: every detail page is rendered on its first visit, then cached and revalidated (ISR).
export function generateStaticParams() {
  return [];
}

const getAnime = cache(async (rawId: string) => {
  const id = /^[1-9]\d{0,9}$/.test(rawId) ? Number(rawId) : NaN;
  if (!(id <= MAX_GRAPHQL_INT)) notFound();

  try {
    const { data, fetchedAt } = await requestAniListCached(AnimeDetailQuery, { id }, REVALIDATE_SECONDS);
    if (!data.Media) notFound();
    return { anime: data.Media, fetchedAt };
  } catch (error) {
    if (error instanceof AniListError && error.status === 404) notFound();
    throw error;
  }
});

/**
 * "Stessa premessa" (M11): a second request, cached as the Detail. If it fails the Detail still shows, without
 * the section: it is a suggestion, not the page's content.
 */
async function getSamePremise(id: number, tags: string[]) {
  if (tags.length === 0) return [];
  try {
    const { data } = await requestAniListCached(SamePremiseQuery, { id, tags: tags.slice(0, QUERY_TAGS) }, REVALIDATE_SECONDS);
    return samePremise(tags, data.Page?.media);
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps<"/[locale]/anime/[id]">): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const { anime } = await getAnime(id);
  return {
    title: animeTitle(anime.title, t),
    description: descriptionToParagraphs(anime.description)[0]?.slice(0, 160),
  };
}

export default async function AnimeDetailPage({ params }: PageProps<"/[locale]/anime/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const { anime, fetchedAt } = await getAnime(id);
  const title = animeTitle(anime.title, t);
  const englishTitle = anime.title?.english && anime.title.english !== title ? anime.title.english : null;
  const paragraphs = descriptionToParagraphs(anime.description);
  const genres = (anime.genres ?? []).filter((genre): genre is string => Boolean(genre));
  const studios = (anime.studios?.nodes ?? []).filter((studio) => studio !== null);
  const season = seasonText(t, anime.season, anime.seasonYear);
  const label = formatSeasonLine(t, anime.format, anime.season, anime.seasonYear);
  const facts = [
    anime.episodes && episodesLabel(t, anime.episodes),
    anime.duration && `${anime.duration} min`,
    studios[0]?.name,
  ].filter(Boolean);
  const info = [
    [t("detail.format"), anime.format && formatLabel(t, anime.format)],
    [t("detail.episodes"), anime.episodes],
    [t("detail.duration"), anime.duration && t("detail.perEpisode", { minutes: anime.duration })],
    [t("detail.season"), season],
    [t("detail.status"), anime.status && statusLabel(t, anime.status)],
  ].filter((row): row is [string, string | number] => Boolean(row[1]));
  const tint = coverTintProps(anime.coverImage?.color);
  const watchLinks = streamingLinks(anime.externalLinks, locale === "en" ? "English" : "Italian");
  const trailer = trailerVideo(anime.trailer);
  const cast = castRows(anime.characters?.edges);
  const premise = await getSamePremise(anime.id, premiseTags(anime.tags));

  return (
    <article className={tint.className} style={tint.style}>
      <header className="detail-header relative">
        {anime.title?.native && <KanjiBackdrop text={anime.title.native} />}
        <div className={`${pageContainer} relative pt-6 pb-14`}>
          <BackLink />
          <div className="mt-4 grid items-end gap-8 md:grid-cols-[minmax(12rem,18rem)_1fr]">
            <DetailCover id={anime.id}>
              <CoverImage
                cover={anime.coverImage}
                title={title}
                sizes="(min-width: 768px) 18rem, min(18rem, 100vw - 2rem)"
                eager
                className="detail-cover max-w-72 rounded-panel border-3 border-ink"
              />
            </DetailCover>
            <div>
              {label && <p className="text-label uppercase text-ink-muted">{label}</p>}
              {/* docs/DESIGN.md, "Dettaglio": at most 3 lines, 2 for the English title; the whole text stays in the page.
                  The clamp clips at the box: line height 1 and 0.09em below show the third line's descenders whole
                  and none of the fourth line (at the display's 0.95 the two overlap). */}
              <DetailTitle title={title} className="mt-2 line-clamp-3 pb-[0.09em] text-display leading-none text-balance">
                {title}
              </DetailTitle>
              {englishTitle && (
                <p title={englishTitle} className="mt-3 line-clamp-2 text-h3 text-ink-muted">
                  {englishTitle}
                </p>
              )}
              {facts.length > 0 && (
                <p className="mt-4 text-small text-ink-muted tabular-nums">{facts.join(" · ")}</p>
              )}
              <NextEpisode schedule={anime.airingSchedule?.nodes} />
              {/* The personal part comes from the browser, so the page itself stays cached (ADR-0004). */}
              <DetailListAction
                media={{
                  id: anime.id,
                  isAdult: false,
                  status: anime.status,
                  title: anime.title,
                  coverImage: anime.coverImage,
                  format: anime.format,
                  season: anime.season,
                  seasonYear: anime.seasonYear,
                  episodes: anime.episodes,
                  duration: anime.duration,
                  nextAiringEpisode: null,
                }}
              />
            </div>
          </div>
        </div>
      </header>

      <div className={`${pageContainer} grid gap-16 pt-16 pb-24 lg:grid-cols-[1fr_20rem]`}>
        <div className="flex max-w-[65ch] flex-col gap-14">
          {trailer && <TrailerPlayer video={trailer} title={title} />}
          <section aria-labelledby="trama">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 id="trama" className="text-h2">
                {t("detail.plot")}
              </h2>
              {paragraphs.length > 0 && <p className="text-small text-ink-muted">{t("detail.plotSource")}</p>}
            </div>
            {paragraphs.length > 0 ? (
              // AniList only has English plots: lang lets screen readers switch voice (WCAG 3.1.2).
              <div lang={locale === "en" ? undefined : "en"}>
                {paragraphs.map((paragraph, index) => (
                  <p key={index} className="mt-4 whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-ink-muted">{t("detail.noPlot")}</p>
            )}
          </section>

          {genres.length > 0 && (
            <section aria-labelledby="generi">
              <h2 id="generi" className="text-h2">
                {t("detail.genres")}
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {genres.map((genre) => (
                  <li key={genre} lang={genreLang(genre, locale)} className="genre-chip rounded-full px-3 py-1 text-small">
                    {genreLabel(t, genre)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <CastList rows={cast} />

          <UpcomingEpisodes schedule={anime.airingSchedule?.nodes} />
        </div>

        <aside aria-label={t("detail.sheet")} className="flex flex-col gap-4 self-start lg:sticky lg:top-[88px]">
          <WhereToWatch links={watchLinks} />
          <section aria-labelledby="informazioni" className="panel-soft rounded-panel bg-surface px-6 py-5">
            <h2 id="informazioni" className="text-h3">
              {t("detail.info")}
            </h2>
            <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-small">
              {info.map(([term, value]) => (
                <div key={term} className="contents">
                  <dt className="text-ink-muted">{term}</dt>
                  <dd className="tabular-nums">{value}</dd>
                </div>
              ))}
              {anime.title?.native && (
                <div className="contents">
                  <dt className="text-ink-muted">{t("detail.nativeTitle")}</dt>
                  <dd lang="ja">{anime.title.native}</dd>
                </div>
              )}
            </dl>
          </section>

          {studios.length > 0 && (
            <section aria-labelledby="studi" className="panel-soft rounded-panel bg-surface px-6 py-5">
              <h2 id="studi" className="text-h3">
                {t("detail.studios")}
              </h2>
              <ul className="mt-3 text-small">
                {studios.map((studio) => (
                  <li key={studio.id}>
                    <Link href={`/studio/${studio.id}`} className="cast-link inline-flex min-h-11 items-center">
                      {studio.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <DataFreshness fetchedAt={fetchedAt} maxAgeSeconds={REVALIDATE_SECONDS} />
        </aside>
      </div>
      {premise.length > 0 && (
        <div className={`${pageContainer} pb-24`}>
          <SamePremise items={premise} />
        </div>
      )}
    </article>
  );
}
