import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AnimeCard } from "@/components/anime-card";
import { BackLink } from "@/components/back-link";
import { DataFreshness } from "@/components/data-freshness";
import { ListToggle } from "@/components/list-actions";
import { idFromParam, notFoundOn404 } from "@/lib/anilist/by-id";
import { StudioAnimeQuery } from "@/lib/anilist/queries";
import { requestAniListCached } from "@/lib/anilist/server";
import { cardGrid } from "@/lib/card-grid";
import { pageContainer } from "@/lib/page-container";
import { animeOnly } from "@/lib/people";

// ADR-0003: a studio's works change rarely, so they are cached for a day.
const REVALIDATE_SECONDS = 86_400;

export function generateStaticParams() {
  return [];
}

const getStudio = cache(async (raw: string) => {
  const { data, fetchedAt } = await requestAniListCached(StudioAnimeQuery, { id: idFromParam(raw) }, REVALIDATE_SECONDS).catch(
    notFoundOn404,
  );
  if (!data.Studio) notFound();
  return { studio: data.Studio, fetchedAt };
});

export async function generateMetadata({ params }: PageProps<"/studio/[id]">): Promise<Metadata> {
  const { studio } = await getStudio((await params).id);
  return { title: studio.name, description: `Gli anime di ${studio.name}, dai più recenti, con i dati di AniList.` };
}

/** M11: a studio's anime, newest first (SPEC, "Studio e doppiatori"). */
export default async function StudioPage({ params }: PageProps<"/studio/[id]">) {
  const { studio, fetchedAt } = await getStudio((await params).id);
  const anime = animeOnly(studio.media?.nodes);

  return (
    <div className={`${pageContainer} pt-6 pb-24`}>
      <BackLink />
      <p className="mt-6 text-label uppercase text-cyan">{studio.isAnimationStudio ? "Studio d'animazione" : "Studio"}</p>
      <h1 className="mt-2 text-display neon-glow">{studio.name}</h1>
      <section aria-labelledby="anime-studio" className="mt-10">
        <h2 id="anime-studio" className="text-h2">
          Anime, dai più recenti
        </h2>
        {anime.length === 0 ? (
          <p className="mt-4 text-ink-muted">AniList non ha anime di questo studio.</p>
        ) : (
          <ul className={`${cardGrid} mt-6`}>
            {anime.map((item) => (
              <li key={item.id}>
                <AnimeCard anime={item} action={<ListToggle media={{ ...item, isAdult: false }} />} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="mt-10">
        <DataFreshness fetchedAt={fetchedAt} maxAgeSeconds={REVALIDATE_SECONDS} />
      </div>
    </div>
  );
}
