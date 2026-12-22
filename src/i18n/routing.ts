import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";
import { englishSegments } from "./paths";

const english = (path: string) => path.replace(/^\/([^/]+)/, (all, first: string) => `/${englishSegments[first as keyof typeof englishSegments] ?? first}`);
const pages = ["/", "/lista", "/calendario", "/statistiche", "/wrapped", "/ricerca", "/accesso", "/anime/[id]", "/studio/[id]", "/persona/[id]"];

// ADR-0006: Italian at the addresses it always had, English under /en with English addresses. The language is
// never guessed from the browser and never kept in a cookie: the address alone says it, so pages stay cached.
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
  pathnames: Object.fromEntries(pages.map((path) => [path, { it: path, en: english(path) }])),
});
