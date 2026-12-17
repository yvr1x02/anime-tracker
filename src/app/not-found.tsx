import Link from "next/link";
import "./globals.css";

// Only for addresses the proxy never sees (with a file extension): the pages' own 404 is [locale]/not-found.tsx.
export default function NotFound() {
  return (
    <html lang="it">
      <body className="p-8">
        <h1 className="text-h1">Pagina non trovata</h1>
        <p className="mt-4">
          <Link href="/" className="text-cyan underline underline-offset-2">
            Torna alla Home
          </Link>
        </p>
      </body>
    </html>
  );
}
