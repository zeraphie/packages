import { describe, expect, test } from "bun:test";

import { HOME_RADIUS } from "../../../src/utils/home/drawing.js";
import { LEVELS } from "../../../src/utils/home/levels.js";
import {
  levelsOfPick,
  levelsRect,
  openingLevels,
  TWO_LEVELS_UNDER_PX,
} from "../../../src/utils/home/view.js";

describe("the box of the world that holds some levels", () => {
  test("holds all four evenly about the home page's middle", () => {
    const all = levelsRect(LEVELS, HOME_RADIUS);
    // Nine columns of a radius and a half between the first and the last, and a radius either end.
    expect(all.right - all.left).toBe(9 * 1.5 * HOME_RADIUS + 2 * HOME_RADIUS);
    expect(all.left).toBe(-all.right);
    expect(all.top).toBe(-all.bottom);
  });

  test("is a wheel's five rows tall", () => {
    const all = levelsRect(LEVELS, HOME_RADIUS);
    expect(all.bottom - all.top).toBeCloseTo(5 * Math.sqrt(3) * HOME_RADIUS);
  });

  test("holds two neighbouring levels, three columns apart", () => {
    const two = levelsRect(["package", "section"], HOME_RADIUS);
    expect(two.right - two.left).toBe(3 * 1.5 * HOME_RADIUS + 2 * HOME_RADIUS);
    expect(two.left).toBe(-two.right);
  });

  test("holds one level as one hex wide, whatever order the levels come in", () => {
    const one = levelsRect(["page"], HOME_RADIUS);
    expect(one.right - one.left).toBe(2 * HOME_RADIUS);
    expect(levelsRect(["section", "package"], HOME_RADIUS)).toEqual(
      levelsRect(["package", "section"], HOME_RADIUS)
    );
  });
});

describe("the levels a view opens on", () => {
  test("are all four on a wide view", () => {
    expect(openingLevels({ width: 1400, height: 860 })).toEqual(LEVELS);
    expect(openingLevels({ width: TWO_LEVELS_UNDER_PX, height: 800 })).toEqual(LEVELS);
  });

  test("are the package wheel with Examples and Docs on a narrow one", () => {
    expect(openingLevels({ width: 390, height: 844 })).toEqual(["package", "section"]);
    expect(openingLevels({ width: TWO_LEVELS_UNDER_PX - 1, height: 800 })).toEqual([
      "package",
      "section",
    ]);
  });
});

describe("the levels a pick should have in view", () => {
  test("are the level picked in and the one to its right", () => {
    expect(levelsOfPick("group")).toEqual(["group", "package"]);
    expect(levelsOfPick("package")).toEqual(["package", "section"]);
    expect(levelsOfPick("section")).toEqual(["section", "page"]);
  });

  test("are the last level with the one before it", () => {
    expect(levelsOfPick("page")).toEqual(["page", "section"]);
  });
});
