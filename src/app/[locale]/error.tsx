"use client";

import { useTranslations } from "next-intl";
import { pageContainer } from "@/lib/page-container";

// In production a server error reaches the browser without its message, so the text can't depend on it.
// AniList is the pages' only data source: this is ADR-0003's message for a page with nothing cached.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations();
  return (
    <div className={`${pageContainer} py-12`}>
      {/* Client components can't export metadata; React hoists this into <head>. */}
      <title>{`${t("error.title")} · Anime Tracker`}</title>
      <h1 className="text-h1">{t("error.title")}</h1>
      <p className="mt-4 text-ink-muted">{t("error.body")}</p>
      <button type="button" onClick={retry} className="button mt-6">
        {t("common.retry")}
      </button>
    </div>
  );
}
