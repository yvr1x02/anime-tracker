import { useTranslations } from "next-intl";
import { type AnimeCardData } from "@/components/anime-card";
import { CoverImage } from "@/components/cover-image";
import { CardCover, CardLink } from "@/components/cover-transition";
import { ListToggle } from "@/components/list-actions";
import { NextEpisode } from "@/components/upcoming-episodes";
import { animeTitle, episodesLabel, formatSeasonLine } from "@/lib/anime-labels";
import { coverTintProps } from "@/lib/cover-tint";

/**
 * "N. 1 della stagione" in the Home's header (docs/DESIGN.md, "Home"): a large card, wholly clickable,
 * with the strong glow of the cover's colour around it. Text from the top: the next episode, which only the
 * browser knows, grows the block downwards and moves nothing (CLS).
 */
export function FeaturedAnime({ anime }: { anime: AnimeCardData }) {
  const t = useTranslations();
  const title = animeTitle(anime.title, t);
  const cover = anime.coverImage;
  const tint = coverTintProps(cover?.medium || cover?.large || cover?.extraLarge ? cover.color : null);
  const facts = [formatSeasonLine(t, anime.format, null, null), anime.episodes && episodesLabel(t, anime.episodes)].filter(
    Boolean,
  );

  return (
    <article
      aria-labelledby={`in-evidenza-${anime.id}`}
      className={`anime-card featured-anime grid grid-cols-[auto_1fr] items-start gap-5 p-5 ${tint.className ?? ""}`}
      style={tint.style}
    >
      <div className="w-[clamp(8rem,10vw,10rem)]">
        <CardCover id={anime.id}>
          <CoverImage cover={cover} title={title} sizes="clamp(8rem, 10vw, 10rem)" eager className="border-3 border-ink" />
        </CardCover>
      </div>
      <div className="min-w-0">
        <p className="inline-block bg-pink px-2 py-1 text-label font-bold uppercase text-on-accent">{t("featured.badge")}</p>
        <h2 id={`in-evidenza-${anime.id}`} className="mt-2 text-h2 text-balance">
          <CardLink id={anime.id} className="anime-card-link">
            {title}
          </CardLink>
        </h2>
        {facts.length > 0 && <p className="mt-2 text-small text-ink-muted tabular-nums">{facts.join(" · ")}</p>}
        <NextEpisode schedule={anime.nextAiringEpisode ? [anime.nextAiringEpisode] : []} />
        <div className="relative z-10 mt-3">
          {/* The season query asks for isAdult: false. */}
          <ListToggle media={{ ...anime, isAdult: false }} />
        </div>
      </div>
    </article>
  );
}
