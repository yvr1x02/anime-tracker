import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { safeReturnPath } from "@/lib/auth/request-checks";
import { oauthConfig } from "@/lib/auth/server";
import { pageContainer } from "@/lib/page-container";

export async function generateMetadata({ params }: PageProps<"/[locale]/accesso">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "login" });
  return { title: t("title") };
}

// Where AniList lists the apps an account authorised, each with "Revoke App" (checked on 2026-11-20).
const ANILIST_APPS_SETTINGS = "https://anilist.co/settings/apps";

const revokeLink = (chunks: ReactNode) => (
  <a href={ANILIST_APPS_SETTINGS} className="text-cyan underline underline-offset-2">
    {chunks}
  </a>
);

const OUTCOMES = ["annullato", "errore", "non-disponibile", "uscito"] as const;

/** Login page: the ADR-0004 statement next to the button, and the outcome of a login or logout. */
export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/accesso">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("login");
  const { esito, da } = await searchParams;
  const outcome = OUTCOMES.find((item) => item === esito);
  const available = oauthConfig() !== null;
  const loginHref = `/api/auth/login?da=${encodeURIComponent(safeReturnPath(typeof da === "string" ? da : null))}`;

  return (
    <div className={`${pageContainer} max-w-2xl py-12`}>
      <h1 className="text-h1">{t("heading")}</h1>
      {outcome && (
        <p role="status" className="panel-soft mt-6 rounded-panel bg-surface px-5 py-4">
          {t.rich(`outcome.${outcome}`, { revoke: revokeLink })}
        </p>
      )}
      <p className="mt-6">{t("unofficial")}</p>
      <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-ink-muted">
        <li>{t("listStays")}</li>
        <li>{t("scope")}</li>
        <li>{t.rich("cookie", { revoke: revokeLink })}</li>
      </ul>
      {available && (
        // A plain link: the login is a server redirect, not a page Next should prefetch.
        <a href={loginHref} className="button button-primary mt-8 inline-flex items-center">
          {t("heading")}
        </a>
      )}
    </div>
  );
}
