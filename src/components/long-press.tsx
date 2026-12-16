"use client";

import { createContext, type PointerEvent, type SyntheticEvent, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { LONG_PRESS_MS, movedTooFar } from "@/lib/long-press";

type Open = () => void;
type Registry = { register: (open: Open | null) => void };

const QuickActionsContext = createContext<Registry | null>(null);

/** Used by the card's action (the "+"), so a long press on the card opens its quick actions. */
export function useRegisterQuickActions(open: Open | null) {
  const registry = useContext(QuickActionsContext);
  useEffect(() => {
    if (!registry || !open) return;
    registry.register(open);
    return () => registry.register(null);
  }, [registry, open]);
}

/**
 * A long press on a card, with a finger only (SPEC, "Tocco prolungato"): after 500ms without moving, the
 * card's quick actions open, and the tap that ends the press does not open the detail. The mouse and the
 * keyboard keep the "+" and the detail, which do the same.
 */
export function useLongPress() {
  const open = useRef<Open | null>(null);
  const timer = useRef(0);
  const start = useRef({ x: 0, y: 0 });
  const fired = useRef(false);

  const registry = useMemo<Registry>(() => ({ register: (fn) => void (open.current = fn) }), []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = 0;
  }, []);

  const handlers = useMemo(
    () => ({
      onPointerDown(event: PointerEvent<HTMLElement>) {
        fired.current = false;
        if (event.pointerType !== "touch" || !event.isPrimary || !open.current) return;
        // The quick actions are inside the card in React's tree: a finger on them is not a press on the card.
        if ((event.target as Element).closest("dialog")) return;
        start.current = { x: event.clientX, y: event.clientY };
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          timer.current = 0;
          fired.current = true;
          navigator.vibrate?.(10);
          open.current?.();
        }, LONG_PRESS_MS);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (movedTooFar(start.current, { x: event.clientX, y: event.clientY })) cancel();
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      // The tap that ends a long press, and the system's own menu for the link, would cover the quick actions.
      onClickCapture(event: SyntheticEvent) {
        if (!fired.current) return;
        fired.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
      onContextMenu(event: SyntheticEvent) {
        if (open.current && (fired.current || timer.current)) event.preventDefault();
      },
    }),
    [cancel],
  );

  return { registry, handlers, Provider: QuickActionsContext.Provider };
}
