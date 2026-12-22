import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DataFreshness } from "@/components/data-freshness";
import { DemoNotice, DemoUnavailable } from "@/components/demo-notice";
import { ListStats } from "@/components/list-stats";
import { MyStats } from "@/components/my-stats";
import { SESSION_COOKIE } from "@/lib/auth/cookies";
import { DEMO_REVALIDATE_SECONDS, readDemoList } from "@/lib/demo-list";
import { Link } from "@/i18n/link";
import { pageContainer } from "@/lib/page-container";

export async function generateMetadata({ params }: PageProps<"/[locale]/statistiche">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "nav" });
  return { title: t("stats") };
}

export default async function StatsPage({ params }: PageProps<"/[locale]/statistiche">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("nav");
  const tw = await getTranslations("wrapped");
  // As La mia lista: the user's own list comes from /api/list; without login, the cached demo list.
  const loggedIn = (await cookies()).has(SESSION_COOKIE);
  const demo = loggedIn ? null : await readDemoList();

  return (
    <div className={`${pageContainer} py-12`}>
      <h1 className="text-h1">{t("stats")}</h1>
      <p className="mt-3">
        <Link href="/wrapped" className="inline-flex min-h-11 items-center text-cyan underline underline-offset-2">
          {tw("fromStats")}
        </Link>
      </p>
      {loggedIn ? (
        <MyStats />
      ) : demo ? (
        <>
          <DemoNotice userName={demo.userName} path="/statistiche" />
          <ListStats entries={demo.entries} />
          <div className="mt-8">
            <DataFreshness fetchedAt={demo.fetchedAt} maxAgeSeconds={DEMO_REVALIDATE_SECONDS} />
          </div>
        </>
      ) : (
        <DemoUnavailable path="/statistiche" />
      )}
    </div>
  );
}
