"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { MouseEvent } from "react";
import { type Locale } from "@/i18n/locales";
import { localePath, parsePath } from "@/i18n/paths";

/**
 * IT/EN in the header (ADR-0006): the same page in the other language, with its query (a search, a filter).
 * The query is read at click time, as for the login link: useSearchParams would need a Suspense boundary.
 */
export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const other: Locale = locale === "it" ? "en" : "it";
  const t = useTranslations("layout");
  const router = useRouter();
  const { internal } = parsePath(usePathname());

  function go(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    router.push(localePath(other, parsePath(window.location.pathname + window.location.search).internal));
  }

  return (
    <NextLink
      href={localePath(other, internal)}
      onClick={go}
      hrefLang={other}
      lang={other}
      className="flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 text-small font-semibold text-ink-muted uppercase hover:text-ink"
    >
      {/* The name starts with the visible code (WCAG 2.5.3), then says where the link leads. */}
      <span aria-hidden="true">{other}</span>
      <span className="sr-only">{t("switchLanguage")}</span>
    </NextLink>
  );
}
