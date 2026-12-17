import { useLocale } from "next-intl";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import type { Locale } from "./locales";
import { localePath } from "./paths";

/**
 * next/link with the Italian (internal) address of a page: in English it becomes the English one under /en
 * (ADR-0006), so the language stays from page to page. Works in server and client components.
 */
export function Link({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const locale = useLocale() as Locale;
  // The login page is never prefetched: it only leads on to AniList, and its prefetch, rewritten by the proxy,
  // could stay open in the browser and keep the page from ever going idle.
  const prefetch = href.startsWith("/accesso") ? false : undefined;
  return <NextLink href={localePath(locale, href)} prefetch={prefetch} {...props} />;
}

/** The same mapping, for router.push and other addresses built in code. */
export function useLocalePath() {
  const locale = useLocale() as Locale;
  return (path: string) => localePath(locale, path);
}
