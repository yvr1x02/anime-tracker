"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, useRef, useState, useSyncExternalStore } from "react";
import { CoverImage } from "@/components/cover-image";
import { EmptyList } from "@/components/empty-list";
import { Link } from "@/i18n/link";
import { intlLocale } from "@/i18n/locales";
import { useI18n } from "@/i18n/use-i18n";
import { animeTitle, genreLabel, genreLang } from "@/lib/anime-labels";
import type { ListEntry } from "@/lib/list";
import { formatScore } from "@/lib/score";
import { drawWrappedImage } from "@/lib/wrapped-image";
import { finishedWithoutDate, monthName, pickYear, type Wrapped, wrappedYear, wrappedYears } from "@/lib/wrapped";

const noSubscription = () => () => {};

/** ?anno= changes in place, with no history entry, as the Calendario's ?giorno=; useSearchParams follows it. */
function showYear(year: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("anno", String(year));
  window.history.replaceState(null, "", url);
}

/**
 * The Wrapped (SPEC, "Wrapped"), from a list already read: no requests of its own. A year at a time, as slides
 * one after the other, then the summary with its picture. `own` only changes what an empty list says.
 */
export function WrappedView({ entries, own = false }: { entries: ListEntry[]; own?: boolean }) {
  const i18n = useI18n();
  const { t } = i18n;
  const years = wrappedYears(entries);
  const year = pickYear(years, useSearchParams().get("anno"));
  const undated = finishedWithoutDate(entries);
  const note = undated > 0 && <p className="mt-4 text-small text-ink-muted">{t("wrapped.withoutDate", { count: undated })}</p>;

  if (entries.length === 0) {
    return (
      <p className="mt-8 text-ink-muted">
        <EmptyList own={own} />
      </p>
    );
  }
  if (year === null) {
    return (
      <>
        <p className="mt-8 text-ink-muted">{t("wrapped.empty")}</p>
        {note}
      </>
    );
  }

  return (
    <>
      {years.length > 1 && (
        <div role="group" aria-label={t("wrapped.years")} className="filter-row mt-6">
          {years.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === year}
              onClick={() => showYear(option)}
              className="button shrink-0 tabular-nums aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-accent"
            >
              {option}
            </button>
          ))}
        </div>
      )}
      {/* A new year starts again from the first slide. */}
      <Slides key={year} wrapped={wrappedYear(entries, year, i18n)} />
      {note}
    </>
  );
}

/**
 * Story-like slides (APG carousel, no rotation): Indietro and Avanti move one at a time, the slide shown is the
 * only one in the page, and its region is polite, so the new slide is read. The bars at the top only repeat
 * the "2 di 6" that each slide is named with.
 */
function Slides({ wrapped }: { wrapped: Wrapped<ListEntry> }) {
  const { t, locale } = useI18n();
  const [current, setCurrent] = useState(0);
  const whole = new Intl.NumberFormat(intlLocale[locale], { maximumFractionDigits: 0 });
  const { year, finished, favourite, genres, studio, busiestMonth } = wrapped;
  const hours = Math.round(wrapped.minutes / 60);

  const slides: { id: string; title: string; body: ReactNode }[] = [
    {
      id: "intro",
      title: t("wrapped.introTitle", { year }),
      body: <Big tone="pink">{t("wrapped.finished", { count: finished.length })}</Big>,
    },
    {
      id: "time",
      title: t("wrapped.timeTitle"),
      body: (
        <>
          <Big tone="cyan">{t("wrapped.hours", { count: hours })}</Big>
          <p className="mt-4 text-h3">{t("wrapped.episodes", { count: wrapped.episodes })}</p>
          <p className="mt-2 text-ink-muted">{t("wrapped.movies", { count: wrapped.movies })}</p>
        </>
      ),
    },
  ];
  if (genres.length > 0) {
    slides.push({
      id: "genres",
      title: t("wrapped.genresTitle"),
      body: (
        <ol className="mt-4 flex flex-col gap-3">
          {genres.map(({ name, count }, index) => (
            <li key={name} className="flex items-baseline gap-4">
              <span className="text-h2 text-pink tabular-nums" aria-hidden="true">
                {index + 1}
              </span>
              <span lang={genreLang(name, locale)} className="text-h2">
                {genreLabel(t, name)}
              </span>
              <span className="text-small text-ink-muted">{t("wrapped.genreCount", { count })}</span>
            </li>
          ))}
        </ol>
      ),
    });
  }
  if (studio) {
    slides.push({
      id: "studio",
      title: t("wrapped.studioTitle"),
      body: (
        <>
          <Big tone="cyan">{studio.name}</Big>
          <p className="mt-4 text-ink-muted">{t("wrapped.studioCount", { count: studio.count })}</p>
        </>
      ),
    });
  }
  if (favourite) {
    const title = animeTitle(favourite.media.title, t);
    slides.push({
      id: "favourite",
      title: t("wrapped.favouriteTitle"),
      body: (
        <div className="mt-4 flex flex-wrap items-end gap-6">
          <div className="w-32 shrink-0 sm:w-40">
            <CoverImage cover={favourite.media.coverImage} title={title} sizes="10rem" className="border-3 border-ink" />
          </div>
          <div className="min-w-0">
            <p className="text-h2 text-balance">
              <Link href={`/anime/${favourite.media.id}`} className="cast-link">
                {title}
              </Link>
            </p>
            <p className="mt-2 text-h3 text-pink tabular-nums">{t("wrapped.favouriteScore", { score: formatScore(favourite.score!, locale) })}</p>
          </div>
        </div>
      ),
    });
  }
  if (busiestMonth) {
    slides.push({
      id: "month",
      title: t("wrapped.monthTitle"),
      body: (
        <>
          <Big tone="pink">{monthName(busiestMonth.month, locale)}</Big>
          <p className="mt-4 text-ink-muted">
            {t("wrapped.monthCount", { month: monthName(busiestMonth.month, locale), count: busiestMonth.count })}
          </p>
        </>
      ),
    });
  }
  const numbers = [
    { value: whole.format(finished.length), label: t("wrapped.animeLabel", { count: finished.length }) },
    { value: whole.format(hours), label: t("wrapped.hoursLabel", { count: hours }) },
    { value: whole.format(wrapped.episodes), label: t("wrapped.episodesLabel", { count: wrapped.episodes }) },
    ...(wrapped.averageScore === null ? [] : [{ value: formatScore(wrapped.averageScore, locale), label: t("wrapped.averageScore") }]),
  ];
  const lines = [
    genres[0] ? t("wrapped.topGenre", { genre: genreLabel(t, genres[0].name) }) : "",
    studio ? t("wrapped.topStudio", { studio: studio.name }) : "",
    favourite ? t("wrapped.favourite", { title: animeTitle(favourite.media.title, t) }) : "",
  ];
  slides.push({
    id: "summary",
    title: t("wrapped.summaryTitle"),
    body: (
      <>
        <dl className="mt-4 grid grid-cols-2 gap-3">
          {numbers.map(({ value, label }) => (
            <div key={label} className="panel-soft flex flex-col-reverse bg-surface px-4 py-3">
              <dt className="text-small text-ink-muted">{label}</dt>
              <dd className="text-h2 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-4 flex flex-col gap-1">
          {lines.filter(Boolean).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <ShareImage
          fileName={`anime-wrapped-${year}.png`}
          text={{ title: t("wrapped.imageTitle", { year }), numbers, lines, footer: t("wrapped.imageFooter") }}
        />
      </>
    ),
  });

  const shown = Math.min(current, slides.length - 1);
  const slide = slides[shown];

  return (
    <section aria-roledescription="carousel" aria-label={t("wrapped.carousel", { year })} className="wrapped mt-6 max-w-2xl">
      <div aria-hidden="true" className="wrapped-bars">
        {slides.map(({ id }, index) => (
          <span key={id} data-done={index <= shown || undefined} />
        ))}
      </div>
      <div aria-live="polite">
        <div
          key={slide.id}
          role="group"
          aria-roledescription="slide"
          aria-label={t("wrapped.slide", { current: shown + 1, total: slides.length })}
          className="wrapped-slide panel overflow-hidden px-6 py-8 sm:px-10"
        >
          <div aria-hidden="true" className="halftone-disc -top-16 -right-16 size-72" />
          <p className="relative text-label uppercase text-cyan">{t("wrapped.introKicker", { year })}</p>
          <h2 className="neon-glow relative mt-2 text-display text-balance">{slide.title}</h2>
          <div className="relative">{slide.body}</div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {/* aria-disabled, not disabled: at either end the focus stays on the button just pressed. */}
        <button
          type="button"
          onClick={() => shown > 0 && setCurrent(shown - 1)}
          aria-disabled={shown === 0}
          className="button aria-disabled:opacity-50"
        >
          {t("wrapped.previous")}
        </button>
        <button
          type="button"
          onClick={() => shown < slides.length - 1 && setCurrent(shown + 1)}
          aria-disabled={shown === slides.length - 1}
          className="button button-primary aria-disabled:opacity-50"
        >
          {t("wrapped.next")}
        </button>
        <span className="text-small text-ink-muted tabular-nums" aria-hidden="true">
          {t("wrapped.slide", { current: shown + 1, total: slides.length })}
        </span>
      </div>
    </section>
  );
}

function Big({ tone, children }: { tone: "pink" | "cyan"; children: ReactNode }) {
  return <p className={`mt-6 text-display-xl text-balance ${tone === "pink" ? "neon-pink" : "text-cyan"}`}>{children}</p>;
}

/**
 * The summary picture, drawn in the browser only when asked (wrapped-image.ts). Shared with the system's share
 * sheet where it takes files, otherwise downloaded.
 */
function ShareImage({ fileName, text }: { fileName: string; text: Parameters<typeof drawWrappedImage>[0] }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "drawing" | "error">("idle");
  // Only the browser knows whether it can share; the server draws no Share button.
  const canShare = useSyncExternalStore(noSubscription, () => "share" in navigator, () => false);
  const link = useRef<HTMLAnchorElement>(null);

  async function image() {
    setState("drawing");
    try {
      const blob = await drawWrappedImage(text);
      setState("idle");
      return new File([blob], fileName, { type: "image/png" });
    } catch {
      setState("error");
      return null;
    }
  }

  async function download() {
    const file = await image();
    if (!file || !link.current) return;
    const url = URL.createObjectURL(file);
    link.current.href = url;
    link.current.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function share() {
    const file = await image();
    if (!file) return;
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: text.title }).catch(() => undefined);
    } else {
      await download();
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={download} disabled={state === "drawing"} className="button button-primary">
          {t("wrapped.download")}
        </button>
        {canShare && (
          <button type="button" onClick={share} disabled={state === "drawing"} className="button">
            {t("wrapped.share")}
          </button>
        )}
      </div>
      <p role="status" className="mt-2 min-h-[1.5em] text-small text-ink-muted">
        {state === "drawing" ? t("wrapped.drawing") : state === "error" ? t("wrapped.imageError") : ""}
      </p>
      {/* Hidden: only clicked from code, with the picture's address. */}
      <a ref={link} download={fileName} hidden aria-hidden="true" tabIndex={-1} />
    </div>
  );
}
