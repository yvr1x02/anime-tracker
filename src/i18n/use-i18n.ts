import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "./locales";

/**
 * `t` from the root namespace and the locale, as the pure functions in src/lib take them (I18n, ADR-0006).
 * `t` keeps next-intl's own type, so components can use t.rich too.
 */
export function useI18n() {
  return { t: useTranslations(), locale: useLocale() as Locale };
}
