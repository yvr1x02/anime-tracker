import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { ANILIST_API_URL, aniListEndpoints, assertRealAniListOnVercel } from "./src/lib/anilist/endpoints";

// Read by `next build` and `next start`: on Vercel a fake AniList address stops both (ADR-0004).
assertRealAniListOnVercel();

// The e2e tests' fake AniList also serves the showcase covers; never set on Vercel (see above).
const { api } = aniListEndpoints();
const fakeAniList = api === ANILIST_API_URL ? "" : ` ${new URL(api).origin}`;

// Security headers for every response (ADR-0005). Scripts keep 'unsafe-inline': Next.js inlines its
// bootstrap scripts, and a nonce would make every page dynamic, losing the shared fetch cache of ADR-0003.
// Everything else is closed: only AniList for data and covers, frames only for trailers, no plugins, no foreign forms.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: https://s4.anilist.co${fakeAniList}`,
  "font-src 'self'",
  "connect-src 'self' https://graphql.anilist.co",
  "frame-ancestors 'none'",
  // The Detail's trailer, loaded only when asked (M11): YouTube without cookies, Dailymotion.
  "frame-src https://www.youtube-nocookie.com https://www.dailymotion.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://anilist.co",
  "manifest-src 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // No cacheComponents: ADR-0003 uses fetch cache with revalidate, which survives deploys.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// ADR-0006: next-intl reads the language's messages from src/i18n/request.ts.
export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
