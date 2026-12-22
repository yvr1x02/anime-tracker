import { type NextRequest, NextResponse } from "next/server";
import { localePath } from "@/i18n/paths";
import { isSameOrigin } from "@/lib/auth/request-checks";
import { clearSession } from "@/lib/auth/server";

/**
 * A plain form POST: the browser then loads a new page, so TanStack Query's in-memory cache, with the
 * user's data, is gone too (ADR-0004). 303 turns the POST into a GET of the page that explains revocation.
 */
export function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers.get("origin"), request.url)) {
    return new NextResponse("Richiesta non valida.", { status: 403 });
  }
  // ?lingua=en from the header's form: the login page in the language the user was reading (ADR-0006).
  const locale = request.nextUrl.searchParams.get("lingua") === "en" ? "en" : "it";
  const response = NextResponse.redirect(new URL(localePath(locale, "/accesso?esito=uscito"), request.url), 303);
  clearSession(response);
  return response;
}
