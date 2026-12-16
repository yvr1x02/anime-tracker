"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type MouseEvent, type ReactNode, type RefObject, useCallback, useRef } from "react";
import { EditEntryButton } from "@/components/entry-editor";
import { useListEditing } from "@/components/list-editing";
import { useRegisterQuickActions } from "@/components/long-press";
import type { MediaListStatus } from "@/gql/graphql";
import { animeTitle, listStatusLabel } from "@/lib/anime-labels";
import { useViewer } from "@/lib/auth/use-viewer";
import { type CardMedia, entrySummary } from "@/lib/list";
import { useListEntry } from "@/lib/my-list";

type Media = CardMedia;

/**
 * Link props to the login page, coming back here afterwards. The query (such as ?q= of a search) is read at
 * click time: useSearchParams would need a Suspense boundary on pages built ahead, like the detail.
 */
function useLoginLink() {
  const pathname = usePathname();
  const router = useRouter();
  return {
    href: `/accesso?da=${encodeURIComponent(pathname)}`,
    onClick(event: MouseEvent<HTMLAnchorElement>) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      router.push(`/accesso?da=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    },
  };
}

/**
 * The card's "+" (docs/DESIGN.md, "Pulsante +"): a toggle. Logged out it leads to the login and says why;
 * logged in it adds to Da vedere, and pressed again asks before removing (ADR-0004).
 */
export function ListToggle({ media }: { media: Media }) {
  const viewer = useViewer();
  const status = useListEntry(media.id, viewer === undefined ? undefined : viewer !== null);
  const { save, remove } = useListEditing();
  const login = useLoginLink();
  const confirm = useRef<HTMLDialogElement>(null);
  const quick = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const loginLink = useRef<HTMLAnchorElement>(null);
  const title = animeTitle(media.title);
  const openQuick = useCallback(() => quick.current?.showModal(), []);
  // M11: a long press on the card opens these quick actions (long-press.tsx).
  useRegisterQuickActions(status.state === "unknown" ? null : openQuick);

  if (status.state === "unknown") return null;
  if (status.state === "logged-out") {
    return (
      <>
        <Link
          {...login}
          ref={loginLink}
          aria-label={`Accedi con AniList per aggiungere «${title}» alla tua lista`}
          className="list-toggle"
        >
          <span aria-hidden="true">+</span>
        </Link>
        <QuickActions dialog={quick} media={media} title={title} onClose={() => loginLink.current?.focus()}>
          <p className="mt-2 text-small text-ink-muted">Per aggiungerlo alla tua lista serve l&apos;accesso con AniList.</p>
          <p className="mt-4">
            <Link {...login} className="button button-primary inline-flex items-center">
              Accedi con AniList
            </Link>
          </p>
        </QuickActions>
      </>
    );
  }

  const entry = status.entry;
  const choose = (next: MediaListStatus) => {
    quick.current?.close();
    if (entry?.status !== next) void save({ media, entry }, { status: next });
  };
  return (
    <>
      <QuickActions dialog={quick} media={media} title={title} onClose={() => button.current?.focus()}>
        <p className="mt-2 text-small text-ink-muted tabular-nums">
          {entry ? `${entry.status ? `${listStatusLabel[entry.status]} · ` : ""}${entrySummary(entry)}` : "Non è nella tua lista."}
        </p>
        <div role="group" aria-label="Stato nella lista" className="mt-4 grid grid-cols-2 gap-2">
          {(Object.keys(listStatusLabel) as MediaListStatus[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={entry?.status === option}
              onClick={() => choose(option)}
              className="button"
            >
              {listStatusLabel[option]}
            </button>
          ))}
        </div>
        {entry && (
          <p className="mt-2">
            <button
              type="button"
              onClick={() => {
                quick.current?.close();
                confirm.current?.showModal();
              }}
              className="button w-full border-danger text-danger"
            >
              Elimina dalla lista
            </button>
          </p>
        )}
      </QuickActions>
      <button
        ref={button}
        type="button"
        aria-pressed={entry !== null}
        aria-label={`${title}: nella mia lista`}
        onClick={() => (entry ? confirm.current?.showModal() : void save({ media, entry: null }, { status: "PLANNING" }))}
        className="list-toggle"
      >
        <span aria-hidden="true">{entry ? "✓" : "+"}</span>
      </button>
      {entry && (
        <dialog
          ref={confirm}
          aria-labelledby={`${media.id}-remove`}
          onClose={() => button.current?.focus()}
          className="entry-editor"
        >
          <p id={`${media.id}-remove`}>Eliminare «{title}» dalla lista su AniList? Non si può annullare.</p>
          <p className="mt-2 text-small text-ink-muted">
            {entry.status && `${listStatusLabel[entry.status]} · `}
            {entrySummary(entry)}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                confirm.current?.close();
                void remove(entry);
              }}
              className="button border-danger text-danger"
            >
              Elimina
            </button>
            <button type="button" onClick={() => confirm.current?.close()} className="button">
              Non eliminare
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}

/**
 * The quick actions of a card (SPEC, "Tocco prolungato"), in a native modal dialog: focus stays inside, Esc
 * closes it, and focus goes back to the card's "+".
 */
function QuickActions({
  dialog,
  media,
  title,
  onClose,
  children,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  media: Media;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <dialog ref={dialog} aria-labelledby={`${media.id}-quick`} onClose={onClose} className="entry-editor">
      <h2 id={`${media.id}-quick`} className="text-h3">
        {title}
      </h2>
      {children}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/anime/${media.id}`} className="button inline-flex items-center">
          Apri la scheda
        </Link>
        <button type="button" onClick={() => dialog.current?.close()} className="button">
          Chiudi
        </button>
      </div>
    </dialog>
  );
}

/** The detail header's primary button: add (choosing the status) or edit the entry; login when logged out. */
export function DetailListAction({ media }: { media: Media }) {
  const viewer = useViewer();
  const status = useListEntry(media.id, viewer === undefined ? undefined : viewer !== null);
  const login = useLoginLink();

  // Same height before the browser knows, so the header does not move.
  if (status.state === "unknown") return <div className="mt-6 min-h-11" />;
  if (status.state === "logged-out") {
    return (
      <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link {...login} className="button button-primary inline-flex items-center">
          Aggiungi alla lista
        </Link>
        <span className="text-small text-ink-muted">Serve l&apos;accesso con AniList.</span>
      </p>
    );
  }

  const { entry } = status;
  return (
    <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
      <EditEntryButton
        target={{ media, entry }}
        label={entry ? "✓ Nella mia lista" : "Aggiungi alla lista"}
        className="button button-primary"
      />
      {entry && (
        <span className="text-small text-ink-muted tabular-nums">
          {entry.status && `${listStatusLabel[entry.status]} · `}
          {entrySummary(entry)}
        </span>
      )}
    </p>
  );
}
