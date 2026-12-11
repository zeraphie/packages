import { describe, expect, test } from "bun:test";

import { cellCentre, leftPoint, rightPoint, rowHeight } from "../../../src/utils/home/lattice.js";

const RADIUS = 64;

describe("the flat-top lattice", () => {
  test("puts column 0, row 0 at the world's origin", () => {
    expect(cellCentre({ column: 0, row: 0 }, RADIUS)).toEqual({ x: 0, y: 0 });
  });

  test("sets columns a radius and a half apart and rows a hex's height apart", () => {
    expect(cellCentre({ column: 2, row: 0 }, RADIUS).x).toBe(3 * RADIUS);
    expect(cellCentre({ column: 0, row: 2 }, RADIUS).y).toBeCloseTo(2 * Math.sqrt(3) * RADIUS);
  });

  test("sits an odd column half a row lower, left of the origin too", () => {
    const half = rowHeight(RADIUS) / 2;
    expect(cellCentre({ column: 1, row: 0 }, RADIUS).y).toBeCloseTo(half);
    expect(cellCentre({ column: -1, row: 0 }, RADIUS).y).toBeCloseTo(half);
    expect(cellCentre({ column: 3, row: -1 }, RADIUS).y).toBeCloseTo(-half);
  });

  test("makes neighbours in touching columns share a side: a hex's height apart, centre to centre", () => {
    const a = cellCentre({ column: 0, row: 0 }, RADIUS);
    const b = cellCentre({ column: 1, row: 0 }, RADIUS);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(rowHeight(RADIUS));
  });

  test("gives a cell's left and right points, a radius either side of its centre", () => {
    const cell = { column: 4, row: 1 };
    const centre = cellCentre(cell, RADIUS);
    expect(leftPoint(cell, RADIUS)).toEqual({ x: centre.x - RADIUS, y: centre.y });
    expect(rightPoint(cell, RADIUS)).toEqual({ x: centre.x + RADIUS, y: centre.y });
  });

  test("scales with the radius", () => {
    const small = cellCentre({ column: 3, row: 2 }, 10);
    const large = cellCentre({ column: 3, row: 2 }, 30);
    expect(large.x).toBeCloseTo(3 * small.x);
    expect(large.y).toBeCloseTo(3 * small.y);
  });
});
