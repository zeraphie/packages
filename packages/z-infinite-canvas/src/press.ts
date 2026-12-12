/**
 * ─ What a press turns out to be ─
 *
 * A press on a canvas is a drag, a tap or the second of a double tap,
 * and which is only known as it goes on. These tell them apart from
 * where the pointer went down, where it is and when; and say which
 * buttons may pan at all. Nothing here listens.
 */

import type { Point } from "./geometry.js";

/** The buttons that pan: the left one, the left and the middle, or any. A finger or a pen always may. */
export type PanButtons = "left" | "left-and-middle" | "any";

/** How presses are told apart. Everything left out takes the value that does least. */
export interface PressOptions {
  /**
   * The mouse buttons that pan.
   *
   * @default "left"
   */
  readonly panButtons?: PanButtons;
  /**
   * How far a press must travel before it is a drag, in pixels. At 0 a press pans from its
   * first move; above 0 a press that stays inside it is left to whatever is under it.
   *
   * @default 0
   */
  readonly dragAfterPx?: number;
  /**
   * How far a press may travel and still be a tap when let go, in pixels.
   *
   * @default 4
   */
  readonly tapWithinPx?: number;
  /**
   * How soon a second tap must follow the first to double it, in milliseconds.
   *
   * @default 300
   */
  readonly doubleTapMs?: number;
  /**
   * How near the first a second tap must land to double it, in pixels.
   *
   * @default 24
   */
  readonly doubleTapPx?: number;
}

/** A tap: where, and when in milliseconds. */
export interface Tap {
  readonly at: Point;
  readonly time: number;
}

// A mouse's buttons, as a pointer event numbers them.
const LEFT_BUTTON = 0;
const MIDDLE_BUTTON = 1;

/**
 * Whether a press may pan: a finger's or a pen's always, a mouse's by its button.
 *
 * @param pointerType - The pointer event's: "mouse", "touch" or "pen".
 * @param button - The pointer event's button: 0 the left, 1 the middle, 2 the right.
 */
export function pansWith(
  pointerType: string,
  button: number,
  panButtons: PanButtons = "left"
): boolean {
  if (pointerType !== "mouse" || panButtons === "any") {
    return true;
  }
  return button === LEFT_BUTTON || (panButtons === "left-and-middle" && button === MIDDLE_BUTTON);
}

/**
 * Whether a press has travelled far enough to be a drag.
 *
 * @param origin - Where the pointer went down.
 * @param now - Where it is.
 * @param dragAfterPx - How far it must travel; left out, any move at all is a drag.
 */
export function hasDragged(origin: Point, now: Point, dragAfterPx = 0): boolean {
  const travelled = distance(origin, now);
  return travelled > 0 && travelled >= dragAfterPx;
}

/**
 * Whether a press let go was a tap: it stayed within a few pixels of where it went down.
 *
 * @param tapWithinPx - How far it may have travelled; 4 when left out.
 */
export function isTap(origin: Point, end: Point, tapWithinPx = 4): boolean {
  return distance(origin, end) < tapWithinPx;
}

/** Whether a tap doubles the one before it: soon enough after it, and near enough to it. */
export function isDoubleTap(tap: Tap, last: Tap | undefined, options: PressOptions = {}): boolean {
  const { doubleTapMs = 300, doubleTapPx = 24 } = options;
  return (
    last !== undefined &&
    tap.time - last.time < doubleTapMs &&
    distance(tap.at, last.at) < doubleTapPx
  );
}

/** The tap to keep for the next one to be held against: none after a double, so a third tap is a single. */
export function tapToHold(tap: Tap, isDouble: boolean): Tap | undefined {
  return isDouble ? undefined : tap;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
