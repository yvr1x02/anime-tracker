import { useTranslations } from "next-intl";
import { Link } from "@/i18n/link";
import type { CastRow, Person } from "@/lib/people";

/**
 * "Personaggi e doppiatori" in the Detail (M11): each character with its Japanese voice actor, whose name links
 * to their page. Pictures are decorative: the names are always beside them.
 */
export function CastList({ rows }: { rows: CastRow[] }) {
  const t = useTranslations("cast");
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="personaggi">
      <h2 id="personaggi" className="text-h2">
        {t("heading")}
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map(({ character, role, voiceActor }) => (
          <li key={character.id} className="panel-soft flex items-center gap-3 bg-surface p-2">
            <Face person={character} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-small font-semibold">{character.name}</p>
              {role && <p className="text-label text-ink-muted">{t(`role.${role}`)}</p>}
            </div>
            {voiceActor && (
              <>
                <div className="min-w-0 flex-1 text-right">
                  <Link href={`/persona/${voiceActor.id}`} className="cast-link text-small font-semibold">
                    <span className="sr-only">{t("voicedBy")}</span>
                    {voiceActor.name}
                  </Link>
                  <p className="text-label text-ink-muted">{t("voiceActing")}</p>
                </div>
                <Face person={voiceActor} />
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Face({ person }: { person: Person }) {
  return person.image ? (
    // eslint-disable-next-line @next/next/no-img-element -- AniList's picture, as the covers (DESIGN.md).
    <img src={person.image} alt="" width={48} height={64} loading="lazy" className="h-16 w-12 shrink-0 border-2 border-ink object-cover" />
  ) : (
    <span aria-hidden="true" className="grid h-16 w-12 shrink-0 place-items-center border-2 border-border-strong bg-raised text-h3 text-ink-muted">
      {person.name.charAt(0)}
    </span>
  );
}
