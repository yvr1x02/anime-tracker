"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/link";
import { pageContainer } from "@/lib/page-container";

// A client component: on the server a not-found page has no params, and reading the language from the request
// would turn the cached pages that call notFound() dynamic. The layout around it already knows the language.
export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className={`${pageContainer} py-12`}>
      {/* React hoists this into <head>, as in error.tsx. */}
      <title>{`${t("title")} · Anime Tracker`}</title>
      <h1 className="text-h1">{t("title")}</h1>
      <p className="mt-4 text-ink-muted">{t("body")}</p>
      <p className="mt-6">
        <Link href="/" className="rounded-control text-cyan underline underline-offset-2">
          {t("home")}
        </Link>
      </p>
    </div>
  );
}
