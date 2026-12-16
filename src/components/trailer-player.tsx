"use client";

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
  const name = `Trailer di ${title}`;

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
        Guarda il trailer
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
          Chiudi il trailer
        </button>
        <a href={video.watchUrl} target="_blank" rel="noopener noreferrer" className="text-small text-cyan underline underline-offset-2">
          Apri su {video.siteName}
          <span className="sr-only"> (si apre in una nuova scheda)</span>
        </a>
      </div>
    </section>
  );
}
