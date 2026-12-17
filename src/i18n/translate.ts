import type { Locale } from "./locales";

/**
 * What the pure functions in src/lib need to speak the page's language (ADR-0006): next-intl's `t` (from the
 * root namespace, keys like "format.TV") and the locale for Intl. Tests build it with createTranslator.
 */
export type Translate = (key: string, values?: Record<string, string | number | Date>) => string;
export type I18n = { t: Translate; locale: Locale };
