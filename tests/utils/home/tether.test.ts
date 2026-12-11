import { describe, expect, test } from "bun:test";

import { leftPoint, rightPoint } from "../../../src/utils/home/lattice.js";
import { pairCell, wheelPlaces } from "../../../src/utils/home/levels.js";
import { tetherBetween } from "../../../src/utils/home/tether.js";

const RADIUS = 64;
const COUNTS = [1, 4, 12, 24];

describe("a tether between two hexes", () => {
  test("runs from the first hex's right point to the second's left point", () => {
    const from = pairCell("group", 0);
    const to = { column: 4, row: 0 };
    const tether = tetherBetween(from, to, RADIUS);
    expect(tether.start).toEqual(rightPoint(from, RADIUS));
    expect(tether.end).toEqual(leftPoint(to, RADIUS));
  });

  test("leaves and arrives level", () => {
    const tether = tetherBetween(pairCell("group", 0), { column: 4, row: 2 }, RADIUS);
    expect(tether.startHandle.y).toBe(tether.start.y);
    expect(tether.endHandle.y).toBe(tether.end.y);
    expect(tether.startHandle.x).toBeGreaterThan(tether.start.x);
    expect(tether.endHandle.x).toBeLessThan(tether.end.x);
  });

  test("reaches half the gap with each handle between two levels", () => {
    const tether = tetherBetween(pairCell("group", 0), { column: 4, row: 0 }, RADIUS);
    const gap = tether.end.x - tether.start.x;
    expect(tether.startHandle.x - tether.start.x).toBeCloseTo(gap / 2);
    expect(tether.end.x - tether.endHandle.x).toBeCloseTo(gap / 2);
  });

  test("keeps a least reach across a short gap, in step with the radius", () => {
    const near = tetherBetween({ column: 0, row: 0 }, { column: 2, row: 0 }, 64);
    expect(near.startHandle.x - near.start.x).toBe(60);
    const small = tetherBetween({ column: 0, row: 0 }, { column: 2, row: 0 }, 32);
    expect(small.startHandle.x - small.start.x).toBe(30);
  });

  for (const count of COUNTS) {
    test(`runs rightward from the picked group to each of ${count} packages shown`, () => {
      for (let picked = 0; picked < count; picked += 1) {
        for (const place of wheelPlaces("package", count, picked)) {
          const tether = tetherBetween(pairCell("group", 0), place.cell, RADIUS);
          expect(tether.end.x).toBeGreaterThan(tether.start.x);
          expect(tether.end).toEqual(leftPoint(place.cell, RADIUS));
        }
      }
    });
  }
});
