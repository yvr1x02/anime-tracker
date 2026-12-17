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
  return <NextLink href={localePath(locale, href)} {...props} />;
}

/** The same mapping, for router.push and other addresses built in code. */
export function useLocalePath() {
  const locale = useLocale() as Locale;
  return (path: string) => localePath(locale, path);
}
