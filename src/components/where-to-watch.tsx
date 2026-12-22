import { useTranslations } from "next-intl";
import type { StreamingLink } from "@/lib/watch";

/**
 * "Dove vederlo" in the Detail's side column (M11, SPEC "Dettaglio"): the legal streaming sites AniList lists,
 * each a link that opens the site in a new tab. AniList does not say in which countries a site carries the anime.
 */
export function WhereToWatch({ links }: { links: StreamingLink[] }) {
  const t = useTranslations();
  return (
    <section aria-labelledby="dove-vederlo" className="panel-soft rounded-panel bg-surface px-6 py-5">
      <h2 id="dove-vederlo" className="text-h3">
        {t("watch.heading")}
      </h2>
      {links.length === 0 ? (
        <p className="mt-3 text-small text-ink-muted">{t("watch.none")}</p>
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-2">
            {links.map((link) => (
              <li key={link.id}>
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="watch-link">
                  {link.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a 64px icon from AniList's host, as the covers.
                    <img src={link.icon} alt="" width={24} height={24} loading="lazy" className="size-6 shrink-0" />
                  ) : (
                    <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center bg-raised text-label font-bold">
                      {link.site.charAt(0)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{link.site}</span>
                    {link.language && <span className="text-ink-muted"> · {t(`watch.language.${link.language}`)}</span>}
                  </span>
                  <span className="sr-only"> {t("common.newTab")}</span>
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-label text-ink-muted">{t("watch.note")}</p>
        </>
      )}
    </section>
  );
}
