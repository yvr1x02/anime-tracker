import { useTranslations } from "next-intl";
import { Link, useLocalePath } from "@/i18n/link";

// The return address is the one in the browser, so the user comes back in the same language.
function useLoginLink(path: string) {
  const localize = useLocalePath();
  return `/accesso?da=${encodeURIComponent(localize(path))}`;
}

/** SPEC, "Accesso": the notice above a page showing the demo profile's list, which links to the login. */
export function DemoNotice({ userName, path }: { userName: string; path: string }) {
  const t = useTranslations("demo");
  const loginHref = useLoginLink(path);
  return (
    <p className="panel-soft mt-6 max-w-2xl rounded-panel bg-surface px-5 py-4">
      {t.rich("notice", {
        name: userName,
        login: (chunks) => (
          <Link href={loginHref} className="text-cyan underline underline-offset-2">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}

/** In place of the page when the demo profile is not set, does not exist or is not public. */
export function DemoUnavailable({ path }: { path: string }) {
  const t = useTranslations("demo");
  const loginHref = useLoginLink(path);
  return (
    <p className="mt-6 max-w-2xl text-ink-muted">
      {t.rich("unavailable", {
        login: (chunks) => (
          <Link href={loginHref} className="text-cyan underline underline-offset-2">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}
