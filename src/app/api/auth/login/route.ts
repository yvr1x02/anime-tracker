import { type NextRequest, NextResponse } from "next/server";
import { localePath, parsePath } from "@/i18n/paths";
import { safeReturnPath } from "@/lib/auth/request-checks";
import { authorizeUrl, newState, oauthConfig, setOAuthState } from "@/lib/auth/server";

/** Starts the Authorization Code Grant (ADR-0004): a fresh `state` in a cookie, then off to AniList. */
export function GET(request: NextRequest) {
  const config = oauthConfig();
  const returnTo = safeReturnPath(request.nextUrl.searchParams.get("da"));
  if (!config) {
    const { locale } = parsePath(returnTo);
    return NextResponse.redirect(new URL(localePath(locale, "/accesso?esito=non-disponibile"), request.url));
  }

  const state = newState();
  const response = NextResponse.redirect(authorizeUrl(config, state));
  setOAuthState(response, state, returnTo);
  return response;
}
