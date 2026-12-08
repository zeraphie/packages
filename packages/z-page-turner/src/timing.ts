import type { PageTurnerEase } from "./options.js";

/** The least a turn takes, in milliseconds: a leaf let go a hair from rest still moves, not jumps. */
const LEAST_TURN = 130;

/**
 * How long a turn takes from partway, in milliseconds: its share of a whole turn, but no less than
 * the least. `span` is how much of the turn is left, 0 to 1.
 */
export function turnDuration(span: number, whole: number): number {
  return Math.max(LEAST_TURN, whole * span);
}

/** A cubic ease out, from 0 to 1. */
export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** A cubic ease in and out, from 0 to 1. */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

/** The ease each option names. */
export const EASES: Readonly<Record<PageTurnerEase, (t: number) => number>> = {
  "in-out": easeInOutCubic,
  out: easeOutCubic,
};
