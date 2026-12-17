import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// ADR-0006: maps each address to its page in src/app/[locale]/ ("/lista" → it, "/en/my-list" → en).
export const proxy = createMiddleware(routing);

export const config = {
  // Every page, not the APIs, Next.js's own files or files with an extension (icons, manifest, robots.txt).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
