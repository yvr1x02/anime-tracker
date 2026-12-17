import { useTranslations } from "next-intl";
import { Link } from "@/i18n/link";

const link = "text-cyan underline underline-offset-2";

/**
 * An empty list says what to do next, as Cosa guardo stasera? does; the demo list, read only, just says it is
 * empty. Used where the whole list is empty, not when a filter leaves nothing.
 */
export function EmptyList({ own }: { own: boolean }) {
  const t = useTranslations("emptyList");
  if (!own) return <>{t("demo")}</>;
  return (
    <>
      {t.rich("own", {
        search: (chunks) => (
          <Link href="/ricerca" className={link}>
            {chunks}
          </Link>
        ),
        season: (chunks) => (
          <Link href="/" className={link}>
            {chunks}
          </Link>
        ),
      })}
    </>
  );
}
