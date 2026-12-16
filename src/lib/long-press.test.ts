import { describe, expect, it } from "vitest";
import { movedTooFar } from "./long-press";

describe("movedTooFar", () => {
  it("a finger trembling a little is still a press", () => {
    expect(movedTooFar({ x: 100, y: 100 }, { x: 106, y: 108 })).toBe(false);
  });

  it("a finger moving more than 10px is a scroll", () => {
    expect(movedTooFar({ x: 100, y: 100 }, { x: 100, y: 111 })).toBe(true);
    expect(movedTooFar({ x: 100, y: 100 }, { x: 108, y: 108 })).toBe(true);
  });
});
