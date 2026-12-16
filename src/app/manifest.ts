import type { MetadataRoute } from "next";

// Lets a phone install the site as an app: home screen icon, full screen, no browser bar.
// Colors are DESIGN.md's `bg`; icons are drawn from src/app/icon.svg.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Anime Tracker",
    short_name: "Anime Tracker",
    description: "I tuoi anime da AniList: stagione, calendario delle uscite e la tua lista.",
    lang: "it",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0E0A1F",
    theme_color: "#0E0A1F",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
