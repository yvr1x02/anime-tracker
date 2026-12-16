// M11: holding a card down on a touch screen opens its quick actions (SPEC, "Tocco prolungato").

/** How long a finger stays down before it counts as a long press: Android's own default. */
export const LONG_PRESS_MS = 500;
/** A finger that moves more than this is scrolling, not pressing. */
export const MOVE_TOLERANCE_PX = 10;

/** True when the finger moved enough from where it started to be a scroll or a swipe. */
export function movedTooFar(start: { x: number; y: number }, now: { x: number; y: number }): boolean {
  return Math.hypot(now.x - start.x, now.y - start.y) > MOVE_TOLERANCE_PX;
}
