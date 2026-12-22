import { useLocale, useTranslations } from "next-intl";
import { EmptyList } from "@/components/empty-list";
import { ScoreChart } from "@/components/score-chart";
import { intlLocale, type Locale } from "@/i18n/locales";
import { genreLabel, genreLang, listStatusLabel } from "@/lib/anime-labels";
import type { ListEntry } from "@/lib/list";
import { formatScore } from "@/lib/score";
import { type Ranked, listStats } from "@/lib/stats";

/** Statistiche (SPEC, docs/DESIGN.md "Statistiche"), from a list already read: no requests of its own. */
export function ListStats({ entries, own = false }: { entries: ListEntry[]; own?: boolean }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  if (entries.length === 0) {
    return (
      <p className="mt-8 text-ink-muted">
        <EmptyList own={own} />
      </p>
    );
  }

  const stats = listStats(entries, { t, locale });
  const wholeNumber = new Intl.NumberFormat(intlLocale[locale], { maximumFractionDigits: 0 });
  const numbers = [
    { label: t("stats.episodes"), value: wholeNumber.format(stats.episodes) },
    { label: t("stats.hours"), value: wholeNumber.format(stats.minutes / 60) },
    { label: t("stats.averageScore"), value: stats.averageScore === null ? "—" : formatScore(stats.averageScore, locale) },
  ];

  return (
    <>
      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {numbers.map(({ label, value }) => (
          <div key={label} className="panel-soft flex flex-col-reverse rounded-panel bg-surface px-5 py-4">
            <dt className="text-small text-ink-muted">{label}</dt>
            <dd className="text-h2 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {stats.withoutDuration > 0 && (
        <p className="mt-3 text-small text-ink-muted">
          {t("stats.withoutDuration", { count: stats.withoutDuration })}
        </p>
      )}
      {stats.averageScore === null && <p className="mt-3 text-small text-ink-muted">{t("stats.noScores")}</p>}

      <section aria-labelledby="per-stato" className="mt-10">
        <h2 id="per-stato" className="text-h2">
          {t("stats.byStatus")}
        </h2>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {stats.byStatus.map(({ status, count }) => (
            <div key={status} className="flex gap-2">
              <dt className="text-ink-muted">{listStatusLabel(t, status)}</dt>
              <dd className="font-semibold tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <ScoreChart counts={stats.scores} href={(score) => `/lista?voto=${score}`} />
        <GenreChart genres={stats.genres} />
      </div>

      <section aria-labelledby="studi" className="mt-10">
        <h2 id="studi" className="text-h2">
          {t("stats.studios")}
        </h2>
        {stats.studios.length === 0 ? (
          <p className="mt-4 text-ink-muted">{t("stats.noStudios")}</p>
        ) : (
          <ol className="mt-4 list-inside list-decimal space-y-1">
            {stats.studios.map(({ name, count }) => (
              <li key={name}>
                {name} <span className="text-ink-muted tabular-nums">· {t("stats.studioCount", { count })}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

/** docs/DESIGN.md, "Grafici": the table is the chart; its bars only repeat the numbers beside them. */
function GenreChart({ genres }: { genres: Ranked[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const highest = genres[0]?.count ?? 0;

  return (
    <section aria-labelledby="generi">
      <h2 id="generi" className="text-h2">
        {t("stats.genres")}
      </h2>
      {genres.length === 0 ? (
        <p className="mt-4 text-ink-muted">{t("stats.noGenres")}</p>
      ) : (
        <table className="mt-4 w-full text-small">
          <caption className="sr-only">{t("stats.genresCaption", { count: genres.length })}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{t("stats.genre")}</th>
              <th scope="col">{t("stats.anime")}</th>
            </tr>
          </thead>
          <tbody>
            {genres.map(({ name, count }) => (
              <tr key={name}>
                <th scope="row" lang={genreLang(name, locale)} className="w-0 whitespace-nowrap py-1 pr-4 text-left font-normal">
                  {genreLabel(t, name)}
                </th>
                <td className="py-1">
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="h-3 flex-1 rounded-sm bg-raised">
                      <span className="block h-full rounded-sm bg-ink-muted" style={{ width: `${(count / highest) * 100}%` }} />
                    </span>
                    <span className="w-8 text-right tabular-nums">{count}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
