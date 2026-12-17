"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { TrailerVideo } from "@/lib/watch";

/**
 * The trailer in the Detail (M11): the player loads only when asked, so nothing goes to the video site before
 * that (YouTube without cookies). Opening moves the focus to "Chiudi il trailer", closing gives it back.
 */
export function TrailerPlayer({ video, title }: { video: TrailerVideo; title: string }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const t = useTranslations();
  const name = t("trailer.name", { title });

  if (!open) {
    return (
      <button
        ref={opener}
        type="button"
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => closer.current?.focus());
        }}
        className="button inline-flex items-center gap-2"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
          <path d="M7 5v14l12-7z" />
        </svg>
        {t("trailer.watch")}
      </button>
    );
  }

  return (
    <section aria-label={name} className="flex flex-col gap-3">
      <div className="panel aspect-video w-full overflow-hidden bg-black">
        <iframe
          src={video.embedUrl}
          title={name}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          ref={closer}
          type="button"
          onClick={() => {
            setOpen(false);
            requestAnimationFrame(() => opener.current?.focus());
          }}
          className="button"
        >
          {t("trailer.close")}
        </button>
        <a href={video.watchUrl} target="_blank" rel="noopener noreferrer" className="text-small text-cyan underline underline-offset-2">
          {t("trailer.openOn", { site: video.siteName })}
          <span className="sr-only"> {t("common.newTab")}</span>
        </a>
      </div>
    </section>
  );
}
