import { AnimeCard, type AnimeCardData } from "@/components/anime-card";
import { ListToggle } from "@/components/list-actions";
import { cardGrid } from "@/lib/card-grid";

/**
 * "Stessa premessa" in the Detail (M11): anime sharing the main tags, each with the tags in common. AniList's
 * tags are in English, so they keep their names with lang="en" (WCAG 3.1.2). Nothing to show: no section.
 */
export function SamePremise({ items }: { items: { anime: AnimeCardData; shared: string[] }[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="stessa-premessa">
      <h2 id="stessa-premessa" className="text-h2">
        Stessa premessa
      </h2>
      <p className="mt-2 text-small text-ink-muted">Anime con gli stessi temi principali, secondo i tag di AniList.</p>
      <ul className={`${cardGrid} mt-6`}>
        {items.map(({ anime, shared }) => (
          <li key={anime.id}>
            <AnimeCard anime={anime} action={<ListToggle media={{ ...anime, isAdult: false }} />}>
              <p className="text-small text-cyan">
                In comune: <span lang="en">{shared.join(", ")}</span>
              </p>
            </AnimeCard>
          </li>
        ))}
      </ul>
    </section>
  );
}
