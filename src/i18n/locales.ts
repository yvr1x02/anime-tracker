// M12 (ADR-0006): the interface's languages. Italian is the default and keeps the addresses it always had;
// English lives under /en, with English addresses.
export const locales = ["it", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "it";

export function isLocale(value: unknown): value is Locale {
  return locales.includes(value as Locale);
}

/** For Intl: dates, times, numbers and sorting follow the language of the page. */
export const intlLocale: Record<Locale, string> = { it: "it-IT", en: "en-GB" };
