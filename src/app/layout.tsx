import type { Metadata, Viewport } from "next";
import { Anton, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { NavigationTracker } from "@/components/back-link";
import { BackFromDetail } from "@/components/cover-transition";
import { ListEditingProvider } from "@/components/list-editing";
import { QueryProvider } from "@/components/query-provider";
import { SearchButton } from "@/components/search-button";
import { BottomNav, SiteNav } from "@/components/site-nav";
import { pageContainer } from "@/lib/page-container";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-space-grotesk",
});

// Titles of pages and sections (docs/DESIGN.md, "Neon manga"): one weight, condensed, set in capitals.
const anton = Anton({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-anton",
});

export const metadata: Metadata = {
  title: {
    template: "%s · Anime Tracker",
    default: "Anime Tracker",
  },
  description:
    "Client non ufficiale di AniList per seguire i propri anime: stagione in corso, ricerca, calendario delle uscite e la tua lista AniList.",
  applicationName: "Anime Tracker",
  appleWebApp: { capable: true, title: "Anime Tracker", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0E0A1F",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className={`${spaceGrotesk.variable} ${anton.variable}`}>
      <head>
        {/* Covers come from AniList's image host: open the connection before the first <img> asks for it (LCP). */}
        <link rel="preconnect" href="https://s4.anilist.co" crossOrigin="" />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#contenuto"
          className="sr-only focus:not-sr-only focus:m-2 focus:flex focus:min-h-11 focus:items-center focus:self-start focus:rounded-control focus:bg-raised focus:px-4 focus:text-small focus:font-semibold"
        >
          Vai al contenuto
        </a>
        {/* Around the header too: the quick search in it shares the search cache with /ricerca. */}
        <QueryProvider>
          <header className="site-header sticky top-0 z-40 h-16">
            <div className={`${pageContainer} flex h-full items-center justify-between gap-4`}>
              <Link href="/" className="site-logo flex min-h-11 items-center gap-3 rounded-control whitespace-nowrap">
                <span aria-hidden="true" className="site-logo-mark">
                  ア
                </span>
                Anime Tracker
              </Link>
              {/* Same order on screen and for the keyboard: navigation, Cerca, account. On phones the items are in BottomNav. */}
              <div className="flex min-w-0 items-center sm:gap-2">
                <SiteNav />
                <SearchButton />
                {/* Suspense: AccountMenu reads the address, which static pages only know in the browser. */}
                <Suspense fallback={null}>
                  <AccountMenu />
                </Suspense>
              </div>
            </div>
          </header>
          {/* tabIndex: focus lands here after Back when no card takes it (cover-transition.tsx). */}
          <main id="contenuto" tabIndex={-1} className="flex-1 focus:outline-none">
            <ListEditingProvider>{children}</ListEditingProvider>
            <NavigationTracker />
            <BackFromDetail />
          </main>
        </QueryProvider>
        <BottomNav />
        <footer className="site-footer border-t-3 border-ink">
          <p className={`${pageContainer} py-8 text-small text-ink-muted`}>
            Anime Tracker è un client non ufficiale per AniList, non affiliato
            ad AniList. Dati forniti da{" "}
            <a
              href="https://anilist.co"
              className="rounded-control text-cyan underline underline-offset-2"
            >
              AniList
            </a>
            .
          </p>
        </footer>
      </body>
    </html>
  );
}
