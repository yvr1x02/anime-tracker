import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { pageContainer } from "@/lib/page-container";
import { AnimeSearch } from "./anime-search";

export async function generateMetadata({ params }: PageProps<"/[locale]/ricerca">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "search" });
  return { title: t("title") };
}

export default async function SearchPage({ params }: PageProps<"/[locale]/ricerca">) {
  setRequestLocale((await params).locale);
  // Rendered per request so the field shows ?q= from the first HTML; nothing here calls AniList (ADR-0003).
  await connection();
  const t = await getTranslations("search");

  return (
    <div className={`${pageContainer} py-12`}>
      <h1 className="text-h1">{t("title")}</h1>
      <AnimeSearch />
    </div>
  );
}
