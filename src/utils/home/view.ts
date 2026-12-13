/**
 * ─ What the home page's camera looks at ─
 *
 * The home page's world is its four levels of hexes, counted from its
 * middle. These say which part of it a view opens on, by the view's
 * size, and which part a pick should bring into view: a box of the
 * world round the levels asked for, tall enough for a wheel's five
 * rows.
 */

import type { ViewSize, WorldRect } from "z-infinite-canvas";
import { placeOf } from "./drawing.js";
import { rowHeight } from "./lattice.js";
import { type Level, LEVEL_COLUMNS, LEVELS } from "./levels.js";

/** A view narrower than this, in pixels, opens on two levels and not on all four. */
export const TWO_LEVELS_UNDER_PX = 720;

// The levels a narrow view opens on: the package wheel, with Examples and Docs.
const NARROW_LEVELS: readonly Level[] = ["package", "section"];

// How many rows a wheel shows above its centre row, and as many below.
const WHEEL_REACH = 2;

/**
 * The box of the world that holds some levels: from the left point of the leftmost one's hexes
 * to the right point of the rightmost one's, and a wheel's five rows tall.
 *
 * @param radius - From a hex's centre to any of its points, in pixels.
 */
export function levelsRect(levels: readonly Level[], radius: number): WorldRect {
  const across = levels.map((level) => placeOf({ column: LEVEL_COLUMNS[level], row: 0 }, radius).x);
  const reach = (WHEEL_REACH + 0.5) * rowHeight(radius);
  return {
    left: Math.min(...across) - radius,
    top: -reach,
    right: Math.max(...across) + radius,
    bottom: reach,
  };
}

/** The levels a view opens on: all four where it is wide enough, or else the package wheel with Examples and Docs. */
export function openingLevels(view: ViewSize): readonly Level[] {
  return view.width < TWO_LEVELS_UNDER_PX ? NARROW_LEVELS : LEVELS;
}

/**
 * The levels a pick should have in view: the level picked in and the one its pick fills, to its
 * right; for the last level, the one before it instead.
 */
export function levelsOfPick(level: Level): readonly Level[] {
  const at = LEVELS.indexOf(level);
  const beside = LEVELS[at + 1] ?? LEVELS[at - 1];
  return beside === undefined ? [level] : [level, beside];
}
