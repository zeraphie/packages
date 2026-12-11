/**
 * ─ A wheel's turn ─
 *
 * A wheel's place is one number, its turn: 0 with its first item on the
 * centre row, 1 with its second, and anything between while it scrolls.
 * A wheel wraps, so a turn of its count is its first item again. Each
 * item shows once: the list is cut at a seam half a row past its
 * furthest item, and an item fades out before it crosses.
 */

import { rowHeight } from "./lattice.js";

// How strongly the faded item at a wheel's end shows: the design's.
const FADED = 0.35;

// How far from the centre row an item is last seen, in rows: half a row past the faded one.
const OUT_OF_SIGHT = 2.5;

// Over how many rows an item fades out as it nears the seam.
const SEAM_FADE = 0.5;

// How long a wheel takes to cover most of the way to where it is going, in milliseconds.
const EASE_MS = 70;

// Nearer than this to where it is going, a wheel is there: a thousandth of a row.
const NEAR = 0.001;

// A mouse wheel that counts in lines sends three for a notch, and a notch turns one item.
const LINES_TO_A_ROW = 3;

/** The item on a wheel's centre row at a turn, or the nearest to it; 0 for a wheel that holds nothing. */
export function pickedAt(turn: number, count: number): number {
  return count <= 0 ? 0 : wrapped(Math.round(turn), count);
}

/**
 * How many rows below the centre row an item sits at a turn, less than 0 above it. The wheel
 * wraps, so of the places an item could take this is the one nearest the centre row, a wheel
 * with an even count keeping its odd one below.
 *
 * @param index - The item, counted from 0.
 * @param count - How many items the wheel holds.
 */
export function rowsAway(index: number, turn: number, count: number): number {
  const seam = seamOf(count);
  return wrapped(index - turn - seam, count) + seam;
}

/**
 * How strongly an item shows that many rows from the centre row, from 0 to 1: whole on the
 * centre row and the row either side, faded on the row beyond, and gone half a row past that or
 * at the seam, whichever is nearer.
 */
export function shownAt(away: number, count: number): number {
  const reach = Math.abs(away);
  if (reach <= 1) {
    return nearSeam(away, count);
  }
  const fade =
    reach <= 2
      ? 1 - (1 - FADED) * (reach - 1)
      : FADED * Math.max(0, (OUT_OF_SIGHT - reach) / (OUT_OF_SIGHT - 2));
  return fade * nearSeam(away, count);
}

/**
 * How strongly the tether to an item shows that many rows from the centre row, from 0 to 1:
 * whole for the picked item and the one either side, and gone by the faded one.
 */
export function tetheredAt(away: number, count: number): number {
  return Math.min(1, Math.max(0, 2 - Math.abs(away))) * nearSeam(away, count);
}

/**
 * Where a turning wheel is a while later, on its way to where it is going: most of the way in
 * the first moments, slowing as it arrives.
 *
 * @param elapsed - How long since `shown` was true, in milliseconds.
 */
export function eased(shown: number, target: number, elapsed: number): number {
  const next = target + (shown - target) * Math.exp(-elapsed / EASE_MS);
  return Math.abs(next - target) < NEAR ? target : next;
}

/**
 * How many rows a scroll turns a wheel: a pixel for a pixel, so the items keep under a finger,
 * and one item for a notch of a wheel that counts in lines or pages.
 *
 * @param delta - The wheel event's `deltaY`.
 * @param mode - The wheel event's `deltaMode`: 0 for pixels, 1 for lines, 2 for pages.
 * @param radius - From a hex's centre to any of its points, in pixels.
 */
export function scrollRows(delta: number, mode: number, radius: number): number {
  if (mode === 1) {
    return delta / LINES_TO_A_ROW;
  }
  return mode === 2 ? delta : delta / rowHeight(radius);
}

// Where the list is cut, in rows from the centre row: half a row above its topmost item.
function seamOf(count: number): number {
  return -(Math.floor((count - 1) / 2) + 0.5);
}

// 1 clear of the seam, falling to 0 on it, so an item is out of sight as it crosses.
function nearSeam(away: number, count: number): number {
  const seam = seamOf(count);
  const clear = Math.min(away - seam, seam + count - away);
  return Math.min(1, Math.max(0, clear / SEAM_FADE));
}

function wrapped(value: number, count: number): number {
  return ((value % count) + count) % count;
}
