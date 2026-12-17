import { type AbstractIntlMessages, createTranslator } from "next-intl";
import en from "../../messages/en.json";
import it from "../../messages/it.json";
import type { Locale } from "./locales";
import type { I18n } from "./translate";

/** For tests of the pure functions in src/lib: the real messages of a language, as the pages pass them. */
export function i18nFor(locale: Locale): I18n {
  const translate = createTranslator({ locale, messages: (locale === "it" ? it : en) as AbstractIntlMessages });
  return { t: (key, values) => translate(key as never, values as never), locale };
}
