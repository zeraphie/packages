/**
 * ─ Where the home page's four levels sit ─
 *
 * The home page reads left to right in four levels: Packages and
 * Internal, the packages of the picked one, Examples and Docs, and the
 * pages of the picked one. The first and third are fixed pairs, one hex
 * above the other. The second and fourth are wheels: the picked item on
 * the centre row, a neighbour either side, one more faded beyond, and
 * the rest out of sight. A pair's column is odd and a wheel's even, so
 * a pair's two hexes sit half a row above and below a wheel's centre
 * row.
 */

import { columnX, type HexCell } from "./lattice.js";

/** A level of the home page, left to right: a group of packages, a package, its examples or its docs, a page. */
export type Level = "group" | "package" | "section" | "page";

/** A level that is a fixed pair of hexes. */
export type PairLevel = "group" | "section";

/** A level that is a wheel. */
export type WheelLevel = "package" | "page";

/** The levels, left to right. */
export const LEVELS: readonly Level[] = ["group", "package", "section", "page"];

/** The column each level takes: three apart, so an empty column lies either side of every tether. */
export const LEVEL_COLUMNS: Readonly<Record<Level, number>> = {
  group: 1,
  package: 4,
  section: 7,
  page: 10,
};

const WHEEL_LEVELS: readonly WheelLevel[] = ["package", "page"];

// The rows a pair takes in its odd column: half a row above and half below a wheel's centre row.
const PAIR_ROWS = [-1, 0] as const;

// How far from the picked item a wheel still shows one: the furthest shown is faded.
const WHEEL_REACH = 2;

/**
 * The cell one of a pair's two hexes takes: the first above, the second below. A pair with one
 * hex keeps it in its own place, so Docs stays below when a package has no examples.
 *
 * @param place - 0 for the first of the pair, 1 for the second.
 */
export function pairCell(level: PairLevel, place: 0 | 1): HexCell {
  return { column: LEVEL_COLUMNS[level], row: PAIR_ROWS[place] };
}

/** One item a wheel shows: which item, the cell it takes, and whether it is the faded one at the wheel's end. */
export interface WheelPlace {
  readonly index: number;
  readonly cell: HexCell;
  readonly isFaded: boolean;
}

/**
 * The items a wheel shows with one picked, top to bottom: the picked item on the centre row, one
 * neighbour above and below, and one more faded beyond each; fewer where the list ends.
 *
 * @param count - How many items the wheel holds.
 * @param picked - The picked item, counted from 0.
 * @throws {RangeError} When the wheel holds items and `picked` is not one of them.
 */
export function wheelPlaces(level: WheelLevel, count: number, picked: number): WheelPlace[] {
  if (count === 0) {
    return [];
  }
  if (!Number.isInteger(picked) || picked < 0 || picked >= count) {
    throw new RangeError(
      `The ${level} wheel was asked to pick item ${picked}, where it holds items 0 to ${count - 1}.`
    );
  }
  const first = Math.max(0, picked - WHEEL_REACH);
  const last = Math.min(count - 1, picked + WHEEL_REACH);
  return Array.from({ length: last - first + 1 }, (_, at) => {
    const index = first + at;
    return {
      index,
      cell: { column: LEVEL_COLUMNS[level], row: index - picked },
      isFaded: Math.abs(index - picked) === WHEEL_REACH,
    };
  });
}

/**
 * The wheel a pointer is nearest to, by how far across it is; the package wheel when it is as
 * near to both.
 *
 * @param x - How far across the world the pointer is, in pixels.
 * @param radius - From a hex's centre to any of its points, in pixels.
 */
export function nearestWheel(x: number, radius: number): WheelLevel {
  const distance = (level: WheelLevel): number =>
    Math.abs(x - columnX(LEVEL_COLUMNS[level], radius));
  return WHEEL_LEVELS.reduce((nearest, level) =>
    distance(level) < distance(nearest) ? level : nearest
  );
}
