import { intlLocale } from "@/i18n/locales";
import type { I18n } from "@/i18n/translate";

const dayKey = (ms: number, timeZone?: string) =>
  new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(ms);

/**
 * "Dati aggiornati alle 15:16." once data is older than its cache (ADR-0003), with the date when it is
 * from another day; null while fresh or when the time is unknown. `fetchedAt` is AniList's `Date` header.
 * `timeZone` is only passed by tests: the app uses the browser's own.
 */
export function dataFreshnessMessage(
  { t, locale }: I18n,
  fetchedAt: string | null,
  maxAgeSeconds: number,
  nowMs: number,
  timeZone?: string,
): string | null {
  const fetchedMs = fetchedAt ? Date.parse(fetchedAt) : NaN;
  if (!(nowMs - fetchedMs > maxAgeSeconds * 1000)) return null;

  const time = new Intl.DateTimeFormat(intlLocale[locale], { hour: "2-digit", minute: "2-digit", timeZone }).format(fetchedMs);
  if (dayKey(fetchedMs, timeZone) === dayKey(nowMs, timeZone)) return t("freshness.today", { time });
  const date = new Intl.DateTimeFormat(intlLocale[locale], { day: "numeric", month: "short", timeZone }).format(fetchedMs);
  return t("freshness.otherDay", { date, time });
}
