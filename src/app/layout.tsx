import type { ReactNode } from "react";

// ADR-0006: the real root layout is src/app/[locale]/layout.tsx, which knows the language for <html lang>.
// This one only lets the few addresses outside a language (a 404 outside the proxy) have a layout.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
