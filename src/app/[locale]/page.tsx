import { getTranslations, setRequestLocale } from "next-intl/server";
import { AiringStrip } from "@/components/airing-strip";
import { AnimeCard } from "@/components/anime-card";
import { ContinueWatching } from "@/components/continue-watching";
import { FeaturedAnime } from "@/components/featured-anime";
import { TonightPicker } from "@/components/tonight-picker";
import { ListToggle } from "@/components/list-actions";
import { SeasonAnimeQuery } from "@/lib/anilist/queries";
import { requestAniListCached } from "@/lib/anilist/server";
import { seasonLabel } from "@/lib/anime-labels";
import { readAiringSoon } from "@/lib/calendar";
import { cardGrid } from "@/lib/card-grid";
import { pageContainer } from "@/lib/page-container";
import { currentSeason } from "@/lib/season";

// ADR-0003: the season is the same for everyone and changes little, so it is cached for 6 hours.
const REVALIDATE_SECONDS = 21_600;
// One featured and 24 in the grid: four rows of six at 1280px. No further pages, as in the search.
const SEASON_SIZE = 25;

export default async function Home({ params }: PageProps<"/[locale]">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations();
  const { season, year } = currentSeason();
  const { data } = await requestAniListCached(
    SeasonAnimeQuery,
    { season, seasonYear: year, perPage: SEASON_SIZE },
    REVALIDATE_SECONDS,
  );
  const [featured, ...others] = (data.Page?.media ?? []).filter((item) => item !== null);
  // The strip is extra: without its weeks (AniList down, nothing cached) the Home shows without it.
  const soon = await readAiringSoon().catch((error: unknown) => {
    console.error(`In onda ora unavailable: ${error instanceof Error ? error.name : "unknown"}`);
    return [];
  });

  return (
    <div className={`home ${pageContainer} pt-5 pb-12`}>
      <AiringStrip episodes={soon} />
      {/* docs/DESIGN.md, "Home": two columns from 1024px, stacked below. */}
      <header className="grid items-stretch gap-x-6 gap-y-8 pb-3 lg:grid-cols-[7fr_5fr]">
        {/* The season's panel (docs/DESIGN.md, "Home"): halftone disc in the corner, the year in neon pink. */}
        <div className="panel overflow-hidden px-6 py-6 sm:px-8">
          <div aria-hidden="true" className="halftone-disc -top-16 -right-16 size-96" />
          <p className="relative text-label uppercase text-cyan">{t("home.currentSeason")}</p>
          <h1 className="neon-glow relative mt-2 text-display-xl">
            {seasonLabel(t, season)}
            <br />
            <span className="neon-pink">{year}</span>
          </h1>
        </div>
        {featured && <FeaturedAnime anime={featured} />}
      </header>

      <TonightPicker />

      <ContinueWatching />

      <section aria-labelledby="stagione" className="mt-4">
        {/*
          Hidden unless suggestions or Continua a guardare are on the page: otherwise a visible heading would push
          the first row below 800px (docs/DESIGN.md); after another grid it separates the two.
        */}
        <h2 id="stagione" className="season-heading text-h2">
          {t("home.otherSeason")}
        </h2>
        {!featured ? (
          <p className="text-ink-muted">{t("home.emptySeason")}</p>
        ) : (
          <ul className={cardGrid}>
            {others.map((item) => (
              <li key={item.id}>
                {/* The query asks for isAdult: false. */}
                <AnimeCard anime={item} action={<ListToggle media={{ ...item, isAdult: false }} />} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
