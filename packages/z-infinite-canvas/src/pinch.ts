/**
 * ─ A pinch, a step at a time ─
 *
 * Two fingers on a canvas move it and zoom it at once: the canvas
 * follows the point between them, and zooms about that point by how
 * much they spread or close. Each move of either finger is one step.
 */

import type { Point } from "./geometry.js";

/** One step of a pinch: how far to pan, then the point on screen to zoom about and by how much. */
export interface PinchStep {
  /** The point between the two fingers now, on screen. */
  readonly anchor: Point;
  /** How much further apart the fingers are than they were: more than 1 zooms in. */
  readonly factor: number;
  /** How far the point between them moved, in screen pixels. */
  readonly dx: number;
  readonly dy: number;
}

/** What two fingers do: nothing; zoom about the point between them; or pan with that point as well. */
export type PinchMode = "none" | "zoom" | "pan-and-zoom";

/** A pinch's step as a mode takes it: none of it, its zoom alone, or all of it. */
export function pinchAs(step: PinchStep, mode: PinchMode = "none"): PinchStep | undefined {
  if (mode === "none") {
    return undefined;
  }
  return mode === "zoom" ? { ...step, dx: 0, dy: 0 } : step;
}

/**
 * What two fingers ask for as they go from one pair of places to the next. Fingers that started
 * on the same spot have no spread to measure, and only pan.
 *
 * @param prev - Where the two fingers were, on screen.
 * @param next - Where they are now, in the same order.
 */
export function pinchStep(prev: readonly [Point, Point], next: readonly [Point, Point]): PinchStep {
  const before = midpoint(prev[0], prev[1]);
  const after = midpoint(next[0], next[1]);
  const spread = separation(prev[0], prev[1]);
  const factor = spread === 0 ? 1 : separation(next[0], next[1]) / spread;
  return { anchor: after, factor, dx: after.x - before.x, dy: after.y - before.y };
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function separation(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
