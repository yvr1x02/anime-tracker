"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Ricerca left the list in M7: the header's Cerca button opens the quick search.
const items = [
  { href: "/lista", label: "La mia lista" },
  { href: "/calendario", label: "Calendario" },
  { href: "/statistiche", label: "Statistiche" },
] as const;

/**
 * Header navigation from 640px (docs/DESIGN.md, "Header e navigazione"): the current page has aria-current and
 * the bar. Below 640px it is not displayed, so the one landmark is BottomNav's.
 */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Principale" className="hidden sm:block">
      <ul className="flex">
        {items.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="nav-link relative flex min-h-11 items-center rounded-control px-3 text-small whitespace-nowrap font-medium text-ink-muted hover:text-ink aria-[current=page]:text-ink"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Below 640px: a bar fixed at the bottom of the screen with the four places, Home included
 * (docs/DESIGN.md, "Barra in basso"). Each item is 25% wide and 64px tall, icon over its name.
 * From 640px it is not displayed, so the one landmark is SiteNav's.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Principale" className="bottom-nav sm:hidden">
      <ul className="grid h-full grid-cols-4">
        {phoneItems.map(({ href, label, icon }) => (
          <li key={href}>
            <Link href={href} aria-current={pathname === href ? "page" : undefined} className="bottom-nav-link">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {icon}
              </svg>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const phoneItems = [
  { href: "/", label: "Home", icon: <path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" /> },
  { href: "/lista", label: "La mia lista", icon: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /> },
  {
    href: "/calendario",
    label: "Calendario",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="16" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>
    ),
  },
  { href: "/statistiche", label: "Statistiche", icon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
] as const;
