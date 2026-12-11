import { describe, expect, test } from "bun:test";

import { rowHeight } from "../../../src/utils/home/lattice.js";
import {
  eased,
  pickedAt,
  rowsAway,
  scrollRows,
  shownAt,
  tetheredAt,
} from "../../../src/utils/home/turn.js";
import { WHEEL_COUNTS } from "./fixtures.js";

/** The turns a wheel is tried at: each item's, both ways round twice, in quarter rows. */
function turnsOf(count: number): number[] {
  return Array.from({ length: 16 * count + 1 }, (_, at) => at / 4 - 2 * count);
}

describe("the item a wheel has picked", () => {
  for (const count of WHEEL_COUNTS) {
    test(`is each of ${count} in turn, and wraps both ways`, () => {
      for (let index = 0; index < count; index += 1) {
        expect(pickedAt(index, count)).toBe(index);
        expect(pickedAt(index + count, count)).toBe(index);
        expect(pickedAt(index - 3 * count, count)).toBe(index);
      }
    });
  }

  test("is the first after the last, and the last before the first", () => {
    expect(pickedAt(12, 12)).toBe(0);
    expect(pickedAt(-1, 12)).toBe(11);
  });

  test("is the nearest item between two", () => {
    expect(pickedAt(2.4, 5)).toBe(2);
    expect(pickedAt(2.6, 5)).toBe(3);
    expect(pickedAt(4.6, 5)).toBe(0);
    expect(pickedAt(-0.4, 5)).toBe(0);
  });

  test("is the first for a wheel that holds nothing", () => {
    expect(pickedAt(3, 0)).toBe(0);
  });
});

describe("how far an item sits from the centre row", () => {
  for (const count of WHEEL_COUNTS) {
    test(`puts the picked of ${count} on the centre row at rest`, () => {
      for (let index = 0; index < count; index += 1) {
        expect(rowsAway(index, index, count)).toBe(0);
        expect(rowsAway(index, index - count, count)).toBe(0);
      }
    });

    test(`gives each of ${count} a row of its own, a row apart, at any turn`, () => {
      for (const turn of turnsOf(count)) {
        const rows = Array.from({ length: count }, (_, index) => rowsAway(index, turn, count));
        const sorted = [...rows].sort((a, b) => a - b);
        for (let at = 1; at < count; at += 1) {
          expect(sorted[at]! - sorted[at - 1]!).toBeCloseTo(1);
        }
      }
    });
  }

  test("puts the last item above the first, and the first below the last", () => {
    expect(rowsAway(11, 0, 12)).toBe(-1);
    expect(rowsAway(0, 11, 12)).toBe(1);
    expect(rowsAway(4, 0, 5)).toBe(-1);
  });

  test("keeps a small wheel's odd item below: one of two, the fourth of four", () => {
    expect(rowsAway(1, 0, 2)).toBe(1);
    expect(rowsAway(0, 1, 2)).toBe(1);
    expect([0, 1, 2, 3].map((index) => rowsAway(index, 0, 4))).toEqual([0, 1, 2, -1]);
    expect([0, 1, 2].map((index) => rowsAway(index, 0, 3))).toEqual([0, 1, -1]);
  });

  test("moves an item up as the wheel turns on", () => {
    expect(rowsAway(3, 2.5, 12)).toBeCloseTo(0.5);
    expect(rowsAway(3, 3.25, 12)).toBeCloseTo(-0.25);
  });
});

describe("how strongly an item shows", () => {
  test("is whole on the centre row and the row either side, faded on the next, gone past it", () => {
    expect(shownAt(0, 12)).toBe(1);
    expect(shownAt(1, 12)).toBe(1);
    expect(shownAt(-1, 12)).toBe(1);
    expect(shownAt(2, 12)).toBeCloseTo(0.35);
    expect(shownAt(-2, 12)).toBeCloseTo(0.35);
    expect(shownAt(2.5, 12)).toBe(0);
    expect(shownAt(-3, 12)).toBe(0);
    expect(shownAt(6, 12)).toBe(0);
  });

  test("fades evenly between the rows", () => {
    expect(shownAt(1.5, 12)).toBeCloseTo(0.675);
    expect(shownAt(2.25, 12)).toBeCloseTo(0.175);
  });

  for (const count of WHEEL_COUNTS) {
    test(`shows no item of ${count} as it crosses from one end of the wheel to the other`, () => {
      for (const turn of turnsOf(count).flatMap((each) => [each, each + 0.01])) {
        for (let index = 0; index < count; index += 1) {
          const before = rowsAway(index, turn, count);
          const after = rowsAway(index, turn + 0.02, count);
          if (Math.abs(after - before) > 0.5) {
            expect(shownAt(before, count)).toBeLessThan(0.05);
            expect(shownAt(after, count)).toBeLessThan(0.05);
          }
        }
      }
    });
  }

  test("shows every item of a small wheel whole at rest, but the fourth of four faded", () => {
    expect([0, 1].map((index) => shownAt(rowsAway(index, 0, 2), 2))).toEqual([1, 1]);
    expect([0, 1, 2].map((index) => shownAt(rowsAway(index, 0, 3), 3))).toEqual([1, 1, 1]);
    const four = [0, 1, 2, 3].map((index) => shownAt(rowsAway(index, 0, 4), 4));
    expect(four[0]).toBe(1);
    expect(four[1]).toBe(1);
    expect(four[2]).toBeCloseTo(0.35);
    expect(four[3]).toBe(1);
  });
});

describe("how strongly an item's tether shows", () => {
  test("is whole for the picked item and the one either side, and gone by the faded one", () => {
    expect(tetheredAt(0, 12)).toBe(1);
    expect(tetheredAt(1, 12)).toBe(1);
    expect(tetheredAt(-1, 12)).toBe(1);
    expect(tetheredAt(1.5, 12)).toBeCloseTo(0.5);
    expect(tetheredAt(2, 12)).toBe(0);
    expect(tetheredAt(-2.2, 12)).toBe(0);
  });

  test("goes with its item at a small wheel's seam", () => {
    expect(tetheredAt(-0.5, 2)).toBe(0);
    expect(tetheredAt(-0.25, 2)).toBeCloseTo(0.5);
  });
});

describe("a wheel gliding to where it is going", () => {
  test("gets nearer every moment, never past it", () => {
    let shown = 0;
    for (let at = 0; at < 20; at += 1) {
      const next = eased(shown, 3, 16);
      expect(next).toBeGreaterThan(shown);
      expect(next).toBeLessThanOrEqual(3);
      shown = next;
    }
  });

  test("arrives, rather than nearing for ever", () => {
    let shown = 5;
    for (let at = 0; at < 100; at += 1) {
      shown = eased(shown, -2, 16);
    }
    expect(shown).toBe(-2);
  });

  test("stays where it is when no time has passed, and is there at once given for ever", () => {
    expect(eased(1, 4, 0)).toBe(1);
    expect(eased(1, 4, Infinity)).toBe(4);
  });
});

describe("how far a scroll turns a wheel", () => {
  test("turns a row for a row's height of pixels, either way", () => {
    expect(scrollRows(rowHeight(64), 0, 64)).toBeCloseTo(1);
    expect(scrollRows(-rowHeight(64) / 2, 0, 64)).toBeCloseTo(-0.5);
    expect(scrollRows(rowHeight(32), 0, 32)).toBeCloseTo(1);
  });

  test("turns nearest one item for a mouse wheel's notch of 100 pixels", () => {
    expect(Math.round(scrollRows(100, 0, 64))).toBe(1);
  });

  test("turns one item for a notch counted as three lines, or as a page", () => {
    expect(scrollRows(3, 1, 64)).toBe(1);
    expect(scrollRows(-1, 2, 64)).toBe(-1);
  });
});
