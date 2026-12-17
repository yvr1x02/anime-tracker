import { useLocale, useTranslations } from "next-intl";
import { AnimeCard, type AnimeCardData } from "@/components/anime-card";
import { ListToggle } from "@/components/list-actions";
import { cardGrid } from "@/lib/card-grid";

/**
 * "Stessa premessa" in the Detail (M11): anime sharing the main tags, each with the tags in common. AniList's
 * tags are in English, so they keep their names with lang="en" (WCAG 3.1.2). Nothing to show: no section.
 */
export function SamePremise({ items }: { items: { anime: AnimeCardData; shared: string[] }[] }) {
  const t = useTranslations("premise");
  const locale = useLocale();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="stessa-premessa">
      <h2 id="stessa-premessa" className="text-h2">
        {t("heading")}
      </h2>
      <p className="mt-2 text-small text-ink-muted">{t("intro")}</p>
      <ul className={`${cardGrid} mt-6`}>
        {items.map(({ anime, shared }) => (
          <li key={anime.id}>
            <AnimeCard anime={anime} action={<ListToggle media={{ ...anime, isAdult: false }} />}>
              <p className="text-small text-cyan">
                {t("shared")}<span lang={locale === "en" ? undefined : "en"}>{shared.join(", ")}</span>
              </p>
            </AnimeCard>
          </li>
        ))}
      </ul>
    </section>
  );
}
