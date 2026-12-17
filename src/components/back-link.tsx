"use client";

import { Link } from "@/i18n/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type MouseEvent, useEffect, useLayoutEffect, useRef } from "react";

// True once the visitor has moved between pages of the app, so "back" stays inside it.
let navigatedInApp = false;
// The page shown before the current commit; null until the first page has hydrated.
let shownPathname: string | null = null;

/**
 * The pathname committed before this render: read in a layout effect during a client navigation, it is the page
 * being left. Null on the page the visitor opened directly.
 */
export function previousPathname() {
  return shownPathname;
}

/** Mounted once in the layout: notices client-side navigations. */
export function NavigationTracker() {
  const pathname = usePathname();
  const firstPathname = useRef(pathname);

  // Before the browser paints the new page, so a click on its Torna indietro, however quick, already knows the
  // visitor came from inside the app (a passive effect could still be pending: a flaky failure on CI).
  useLayoutEffect(() => {
    if (pathname !== firstPathname.current) navigatedInApp = true;
  }, [pathname]);

  // A passive effect runs after the new page's layout effects, which still see the page being left.
  useEffect(() => {
    shownPathname = pathname;
  }, [pathname]);

  return null;
}

/**
 * "← Torna indietro" (docs/DESIGN.md, Dettaglio): back in history when the previous page is in the app,
 * so a search keeps its results; otherwise, for a page opened directly, a plain link to the Home.
 */
export function BackLink() {
  const router = useRouter();
  const t = useTranslations("common");

  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    const newTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (!navigatedInApp || newTab) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link
      href="/"
      onClick={goBack}
      className="inline-flex min-h-11 items-center gap-1 rounded-control text-small text-cyan underline-offset-2 hover:underline"
    >
      <span aria-hidden="true">←</span> {t("back")}
    </Link>
  );
}
