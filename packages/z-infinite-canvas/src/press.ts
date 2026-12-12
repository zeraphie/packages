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

/** What a press on a link, a button or a field does: it is left to the control, or it pans as any other. */
export type ControlPresses = "leave" | "take";

/**
 * When the canvas takes hold of a pointer: once its press is a drag, so a press that stays put is
 * still a click on what is under it; or as it lands, so nothing under it hears of it.
 */
export type PointerHold = "on-drag" | "on-press";

/** What becomes of the click a browser sends when a drag is let go: it is kept, or swallowed. */
export type DragClick = "keep" | "swallow";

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
   * What a press on a link, a button or a field inside the canvas does.
   *
   * @default "leave"
   */
  readonly controls?: ControlPresses;
  /**
   * When the canvas takes hold of a pointer.
   *
   * @default "on-drag"
   */
  readonly hold?: PointerHold;
  /**
   * What becomes of the click that ends a drag.
   *
   * @default "keep"
   */
  readonly clickAfterDrag?: DragClick;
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

/** A press as it lands: what made it, and whether it landed on a control inside the canvas. */
export interface PressInput {
  /** The pointer event's: "mouse", "touch" or "pen". */
  readonly pointerType: string;
  /** The pointer event's button: 0 the left, 1 the middle, 2 the right. */
  readonly button: number;
  readonly isOnControl: boolean;
}

/** The controls a press is left to, as a selector: links, buttons, fields and their labels. */
export const CONTROLS = "a, button, input, select, textarea, label, [contenteditable]";

/** Whether the canvas takes a press: not one on a control it leaves alone, and only by a button that pans. */
export function takesPress(press: PressInput, options: PressOptions = {}): boolean {
  if (press.isOnControl && (options.controls ?? "leave") === "leave") {
    return false;
  }
  return pansWith(press.pointerType, press.button, options.panButtons);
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
