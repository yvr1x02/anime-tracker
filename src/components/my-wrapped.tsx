"use client";

import { OwnList } from "@/components/my-list";
import { WrappedView } from "@/components/wrapped-view";

/** The Wrapped for a logged-in user, from the list kept for the session (ADR-0004). */
export function MyWrapped() {
  return (
    <OwnList path="/wrapped" placeholder={<div aria-hidden="true" className="mt-8 h-96 max-w-2xl rounded-panel bg-raised" />}>
      {(entries) => <WrappedView entries={entries} own />}
    </OwnList>
  );
}
