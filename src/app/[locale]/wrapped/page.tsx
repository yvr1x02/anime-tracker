import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DataFreshness } from "@/components/data-freshness";
import { DemoNotice, DemoUnavailable } from "@/components/demo-notice";
import { MyWrapped } from "@/components/my-wrapped";
import { WrappedView } from "@/components/wrapped-view";
import { SESSION_COOKIE } from "@/lib/auth/cookies";
import { DEMO_REVALIDATE_SECONDS, readDemoList } from "@/lib/demo-list";
import { pageContainer } from "@/lib/page-container";

export async function generateMetadata({ params }: PageProps<"/[locale]/wrapped">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "wrapped" });
  return { title: t("title"), description: t("description") };
}

/** M12: the year in anime (SPEC, "Wrapped"), as Statistiche from the list already read: no requests of its own. */
export default async function WrappedPage({ params }: PageProps<"/[locale]/wrapped">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("wrapped");
  // As Statistiche: the user's own list comes from /api/list; without login, the cached demo list.
  const loggedIn = (await cookies()).has(SESSION_COOKIE);
  const demo = loggedIn ? null : await readDemoList();

  return (
    <div className={`${pageContainer} py-12`}>
      <h1 className="text-h1">{t("heading")}</h1>
      {loggedIn ? (
        <MyWrapped />
      ) : demo ? (
        <>
          <DemoNotice userName={demo.userName} path="/wrapped" />
          <WrappedView entries={demo.entries} />
          <div className="mt-8">
            <DataFreshness fetchedAt={demo.fetchedAt} maxAgeSeconds={DEMO_REVALIDATE_SECONDS} />
          </div>
        </>
      ) : (
        <DemoUnavailable path="/wrapped" />
      )}
    </div>
  );
}
