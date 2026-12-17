import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cache } from "react";
import { AnimeCard } from "@/components/anime-card";
import { BackLink } from "@/components/back-link";
import { DataFreshness } from "@/components/data-freshness";
import { ListToggle } from "@/components/list-actions";
import { idFromParam, notFoundOn404 } from "@/lib/anilist/by-id";
import { StaffAnimeQuery } from "@/lib/anilist/queries";
import { requestAniListCached } from "@/lib/anilist/server";
import { cardGrid } from "@/lib/card-grid";
import { pageContainer } from "@/lib/page-container";
import { staffRoles } from "@/lib/people";

// ADR-0003: a voice actor's roles change rarely, so they are cached for a day.
const REVALIDATE_SECONDS = 86_400;
const IMAGE_HOST = "https://s4.anilist.co/";

export function generateStaticParams() {
  return [];
}

const getStaff = cache(async (raw: string) => {
  const { data, fetchedAt } = await requestAniListCached(StaffAnimeQuery, { id: idFromParam(raw) }, REVALIDATE_SECONDS).catch(
    notFoundOn404,
  );
  if (!data.Staff?.name?.full) notFound();
  return { staff: data.Staff, name: data.Staff.name.full, fetchedAt };
});

export async function generateMetadata({ params }: PageProps<"/[locale]/persona/[id]">): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "person" });
  const { name } = await getStaff(id);
  return { title: name, description: t("description", { name }) };
}

/** M11: a voice actor and the characters they voice, newest anime first (SPEC, "Studio e doppiatori"). */
export default async function PersonPage({ params }: PageProps<"/[locale]/persona/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("person");
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const { staff, name, fetchedAt } = await getStaff(id);
  const roles = staffRoles(staff.characterMedia?.edges);
  const image = staff.image?.large?.startsWith(IMAGE_HOST) ? staff.image.large : null;

  return (
    <div className={`${pageContainer} pt-6 pb-24`}>
      <BackLink />
      <header className="mt-6 flex flex-wrap items-end gap-6">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- AniList's photo, as the covers (DESIGN.md).
          <img src={image} alt="" width={160} height={240} className="aspect-[2/3] w-32 border-3 border-ink object-cover sm:w-40" />
        )}
        <div className="min-w-0">
          <p className="text-label uppercase text-cyan">{t("kicker")}</p>
          <h1 className="mt-2 text-display neon-glow text-balance">{name}</h1>
          {staff.name?.native && (
            <p lang="ja" className="mt-3 text-h3 text-ink-muted">
              {staff.name.native}
            </p>
          )}
        </div>
      </header>
      <section aria-labelledby="ruoli" className="mt-10">
        <h2 id="ruoli" className="text-h2">
          {t("heading")}
        </h2>
        {roles.length === 0 ? (
          <p className="mt-4 text-ink-muted">{t("empty")}</p>
        ) : (
          <ul className={`${cardGrid} mt-6`}>
            {roles.map(({ anime, characters }) => (
              <li key={anime.id}>
                <AnimeCard anime={anime} action={<ListToggle media={{ ...anime, isAdult: false }} />}>
                  {characters.length > 0 && <p className="text-small text-cyan">{t("voiceOf", { names: list.format(characters) })}</p>}
                </AnimeCard>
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
