/**
 * ─ A far place, in cells ─
 *
 * A shader holds a position in 32 bits, which far from the origin is
 * no longer exact to a pixel. So a position goes to it in two parts:
 * the cell of a grid it sits in, a whole number, and where it sits
 * inside that cell, a small number that stays exact however far the
 * camera has gone.
 */

import type { Point } from "./geometry.js";

/** A position in two parts: the cell of a grid it sits in, and where it sits inside that cell. */
export interface CellSplit {
  /** The cell, counted in whole cells each way from the origin. */
  readonly cell: Point;
  /** The place inside the cell, each way from 0 up to the cell's size. */
  readonly within: Point;
}

/** Which cell of a grid `size` world units wide a coordinate falls in. */
export function cellOf(value: number, size: number): number {
  return Math.floor(value / size);
}

/** Where a coordinate sits inside its cell, from 0 up to `size`. */
export function withinCell(value: number, size: number): number {
  return value - cellOf(value, size) * size;
}

/** A position split by a grid of square cells `size` world units wide. */
export function splitByCell(point: Point, size: number): CellSplit {
  return {
    cell: { x: cellOf(point.x, size), y: cellOf(point.y, size) },
    within: { x: withinCell(point.x, size), y: withinCell(point.y, size) },
  };
}
