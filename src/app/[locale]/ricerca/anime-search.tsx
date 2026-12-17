"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode, type SelectHTMLAttributes, useEffect, useState } from "react";
import { AnimeCard, AnimeCardSkeleton } from "@/components/anime-card";
import { ListToggle } from "@/components/list-actions";
import { formatLabel, genreLabel, statusLabel } from "@/lib/anime-labels";
import { useLocalePath } from "@/i18n/link";
import { cardGrid } from "@/lib/card-grid";
import {
  describeFilters,
  FIRST_YEAR,
  FORMATS,
  GENRES,
  hasFilters,
  lastYear,
  PARAM,
  parseFilters,
  type SearchFilters,
  searchAddress,
  SORTS,
  STATUSES,
} from "@/lib/search-filters";
import { MAX_QUERY_LENGTH, PER_PAGE, searchProblem, useAnimeSearch } from "@/lib/use-anime-search";

/**
 * Search field, filters and results. ?q= and the filters are read from the current address, so coming back
 * from a detail page keeps the search.
 */
export function AnimeSearch() {
  const params = useSearchParams();
  const initialQuery = (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH);
  const [input, setInput] = useState(initialQuery);
  const [filters, setFilters] = useState(() => parseFilters(params));
  const state = useAnimeSearch(input, initialQuery.trim(), filters);
  const { term, setTerm, ready, search, waitSeconds, loading, results } = state;
  const t = useTranslations();
  const localize = useLocalePath();
  const problem = searchProblem(t, state);

  // Keeps the address shareable without a server round trip or a history entry per search. Only on a real
  // change: replacing on mount, before Next stores its own history state, would break the back button.
  useEffect(() => {
    const address = searchAddress(term, filters);
    if (address === searchAddress((parseQ(window.location.search) ?? "").trim(), parseFilters(new URLSearchParams(window.location.search)))) return;
    window.history.replaceState(null, "", localize(address));
  }, [term, filters, localize]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTerm(input.trim());
  }

  return (
    <>
      {/* Without JavaScript the form still updates ?q=; results need the browser. */}
      <form role="search" action={localize("/ricerca")} onSubmit={submit} className="mt-6 flex max-w-4xl flex-wrap items-end gap-3">
        <div className="flex min-w-0 max-w-lg flex-1 flex-col gap-2">
          <label htmlFor="ricerca-titolo" className="text-small font-medium">
            {t("search.field")}
          </label>
          <input
            id="ricerca-titolo"
            name="q"
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={MAX_QUERY_LENGTH}
            autoComplete="off"
            aria-describedby="ricerca-aiuto"
            className="min-h-11 w-full rounded-control border border-border-strong bg-surface px-4 text-body text-ink"
          />
        </div>
        <button type="submit" className="button">
          {t("search.submit")}
        </button>
        <p id="ricerca-aiuto" className="w-full text-small text-ink-muted">
          {t("search.help")}
        </p>
        <Filters filters={filters} hasTerm={term !== ""} onChange={setFilters} />
      </form>

      <div role="status" className="mt-8">
        {loading && waitSeconds === null && <span className="sr-only">{t("common.loading")}</span>}
        {problem && <p>{problem}</p>}
        {results && results.length > 0 && (
          <p className="text-small text-ink-muted">
            {results.length === PER_PAGE ? t("search.firstResults", { count: PER_PAGE }) : t("search.results", { count: results.length })}{" "}
            {term ? t("search.forTerm", { term }) : t("search.withFilters")}
            {hasFilters(filters) && (term ? ` · ${describeFilters(t, filters)}` : ` ${describeFilters(t, filters)}`)}
          </p>
        )}
      </div>

      {ready && search.isError && (
        <button type="button" onClick={() => search.refetch()} className="button mt-4">
          {t("common.retry")}
        </button>
      )}

      <div aria-busy={loading}>
        {loading && (
          <ul aria-hidden="true" className={`${cardGrid} mt-4`}>
            {Array.from({ length: 12 }, (_, index) => (
              <li key={index}>
                <AnimeCardSkeleton />
              </li>
            ))}
          </ul>
        )}

        {results && results.length > 0 && (
          <>
            {/* The cards' titles are h3: a heading for the results, for screen readers, keeps the order (h1, h2, h3). */}
            <h2 className="sr-only">{t("search.resultsHeading")}</h2>
            {/* A new key per search restarts the cascade; results already in memory (back from a detail page) don't cascade. */}
            <ul key={term} className={`${cardGrid} mt-4`}>
              {results.map((anime, index) => (
                <li
                  key={anime.id}
                  className={search.isFetchedAfterMount ? "card-cascade" : undefined}
                  style={{ "--i": index } as CSSProperties}
                >
                  {/* Search never returns adult anime (isAdult: false in the query). */}
                  <AnimeCard anime={anime} action={<ListToggle media={{ ...anime, isAdult: false }} />} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function parseQ(search: string) {
  return new URLSearchParams(search).get("q");
}

const selectClass = "min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 text-body text-ink";

/**
 * M11: genre, format, state, year and order. Each change searches at once: a choice is made once, not typed
 * (ADR-0003). Without JavaScript they go in the address with the title, like ?q=.
 */
function Filters({ filters, hasTerm, onChange }: { filters: SearchFilters; hasTerm: boolean; onChange: (filters: SearchFilters) => void }) {
  const set = (key: keyof SearchFilters) => (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    onChange({ ...filters, [key]: value === "" ? undefined : key === "year" ? Number(value) : value });
  };
  const t = useTranslations();
  const years = Array.from({ length: lastYear() - FIRST_YEAR + 1 }, (_, index) => lastYear() - index);

  return (
    <fieldset className="panel-soft mt-2 grid w-full grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-5">
      <legend className="px-1 text-label uppercase text-cyan">{t("search.filters")}</legend>
      <Select id="filtro-genere" name={PARAM.genre} label={t("search.genre")} value={filters.genre ?? ""} onChange={set("genre")}>
        <option value="">{t("search.all")}</option>
        {GENRES.map((genre) => (
          <option key={genre} value={genre}>
            {genreLabel(t, genre)}
          </option>
        ))}
      </Select>
      <Select id="filtro-formato" name={PARAM.format} label={t("search.format")} value={filters.format ?? ""} onChange={set("format")}>
        <option value="">{t("search.all")}</option>
        {FORMATS.map((format) => (
          <option key={format} value={format}>
            {formatLabel(t, format)}
          </option>
        ))}
      </Select>
      <Select id="filtro-stato" name={PARAM.status} label={t("search.status")} value={filters.status ?? ""} onChange={set("status")}>
        <option value="">{t("search.all")}</option>
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {statusLabel(t, status)}
          </option>
        ))}
      </Select>
      <Select id="filtro-anno" name={PARAM.year} label={t("search.year")} value={filters.year?.toString() ?? ""} onChange={set("year")}>
        <option value="">{t("search.all")}</option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </Select>
      <Select id="filtro-ordine" name={PARAM.order} label={t("search.order")} value={filters.order ?? ""} onChange={set("order")}>
        <option value="">{hasTerm ? t("search.relevance") : t("search.popularity")}</option>
        {Object.keys(SORTS)
          .filter((key) => hasTerm || key !== "popolarita")
          .map((key) => (
            <option key={key} value={key}>
              {t(`search.sort.${key}`)}
            </option>
          ))}
      </Select>
      {hasFilters(filters) && (
        <button type="button" onClick={() => onChange(filters.order ? { order: filters.order } : {})} className="button col-span-full justify-self-start">
          {t("search.clearFilters")}
        </button>
      )}
    </fieldset>
  );
}

function Select({
  id,
  label,
  children,
  ...props
}: { id: string; label: string; children: ReactNode } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id" | "className">) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-small font-medium">
        {label}
      </label>
      <select id={id} className={selectClass} {...props}>
        {children}
      </select>
    </div>
  );
}
