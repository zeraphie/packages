import { describe, expect, test } from "bun:test";

import {
  OVER_THE_TOP,
  firstPageOf,
  isBehind,
  leafAngle,
  leafCount,
  leafPages,
  leafPose,
  leavesBetween,
  pagesToShow,
  spreadCount,
  spreadOf,
  uprightAt,
} from "../src/index.js";

describe("a book's leaves, two pages open", () => {
  test("counts two pages to a spread, and a leaf more than the spreads", () => {
    expect(spreadCount(6, 2)).toBe(3);
    expect(spreadCount(5, 2)).toBe(3);
    expect(spreadCount(0, 2)).toBe(1);
    expect(leafCount(6, 2)).toBe(4);
  });

  test("puts a right page on a leaf's front and the next left page on its back", () => {
    expect(leafPages(1, 6, 2)).toEqual({ front: 1, back: 2 });
    expect(leafPages(2, 6, 2)).toEqual({ front: 3, back: 4 });
  });

  test("gives the first leaf only a back, and the last only a front", () => {
    expect(leafPages(0, 6, 2)).toEqual({ front: undefined, back: 0 });
    expect(leafPages(3, 6, 2)).toEqual({ front: 5, back: undefined });
  });

  test("leaves the last leaf bare when the pages are odd", () => {
    expect(leafPages(3, 5, 2)).toEqual({ front: undefined, back: undefined });
    expect(leafPages(2, 5, 2)).toEqual({ front: 3, back: 4 });
  });

  test("finds the spread a page lies open at, and a spread's first page", () => {
    expect(spreadOf(0, 2)).toBe(0);
    expect(spreadOf(1, 2)).toBe(0);
    expect(spreadOf(4, 2)).toBe(2);
    expect(firstPageOf(2, 2)).toBe(4);
  });
});

describe("a book's leaves, one page open", () => {
  test("counts a spread to a page", () => {
    expect(spreadCount(6, 1)).toBe(6);
    expect(spreadCount(0, 1)).toBe(1);
    expect(leafCount(6, 1)).toBe(7);
  });

  test("puts each page on the front of a leaf of its own, with nothing on the back", () => {
    expect(leafPages(1, 6, 1)).toEqual({ front: 0, back: undefined });
    expect(leafPages(6, 6, 1)).toEqual({ front: 5, back: undefined });
  });

  test("leaves the first leaf bare", () => {
    expect(leafPages(0, 6, 1)).toEqual({ front: undefined, back: undefined });
  });

  test("lays the pages turned past out of the way, and the open page on top", () => {
    const poses = [1, 2, 3, 4].map((leaf) => leafPose(leaf, 5, 1, undefined));
    expect(poses.map((pose) => pose.turned)).toEqual([1, 0, 0, 0]);
    expect(poses[1]?.depth).toBeGreaterThan(poses[2]?.depth ?? 0);
  });

  test("finds the spread a page lies open at, and a spread's first page", () => {
    expect(spreadOf(4, 1)).toBe(4);
    expect(firstPageOf(4, 1)).toBe(4);
  });

  test("keeps the same page open when the book goes from two pages to one and back", () => {
    expect(spreadOf(firstPageOf(2, 2), 1)).toBe(4);
    expect(spreadOf(firstPageOf(5, 1), 2)).toBe(2);
  });
});

describe("a leaf's angle", () => {
  test("with two pages open, swings half a circle about the spine", () => {
    expect(leafAngle(0, 2)).toBeCloseTo(0, 12);
    expect(leafAngle(0.5, 2)).toBe(-90);
    expect(leafAngle(1, 2)).toBe(-180);
  });

  test("with one page open, goes over the top and then round behind the book", () => {
    expect(leafAngle(0, 1)).toBe(0);
    expect(leafAngle(OVER_THE_TOP / 2, 1)).toBeCloseTo(90, 9);
    expect(leafAngle(OVER_THE_TOP, 1)).toBeCloseTo(180, 9);
    expect(leafAngle((1 + OVER_THE_TOP) / 2, 1)).toBeCloseTo(270, 9);
    expect(leafAngle(1, 1)).toBeCloseTo(360, 9);
  });

  test("is behind the book only on one page, once over the top", () => {
    expect(isBehind(OVER_THE_TOP, 1)).toBe(false);
    expect(isBehind(0.8, 1)).toBe(true);
    expect(isBehind(1, 2)).toBe(false);
  });

  test("falls on from upright", () => {
    expect(uprightAt(2)).toBe(0.5);
    expect(leafAngle(uprightAt(1), 1)).toBeCloseTo(90, 9);
  });
});

describe("pagesToShow", () => {
  test("shows two pages when two of the least page width fit", () => {
    expect(pagesToShow(720, 360)).toBe(2);
    expect(pagesToShow(1400, 360)).toBe(2);
  });

  test("shows one page in less room", () => {
    expect(pagesToShow(719, 360)).toBe(1);
  });
});

describe("leavesBetween", () => {
  test("one spread forward turns the leaf between them", () => {
    expect(leavesBetween(0, 1)).toEqual([1]);
  });

  test("several spreads forward lift the nearest leaf on the right first", () => {
    expect(leavesBetween(0, 3)).toEqual([1, 2, 3]);
  });

  test("several spreads back lift the nearest leaf on the left first", () => {
    expect(leavesBetween(3, 0)).toEqual([3, 2, 1]);
  });

  test("staying put turns nothing", () => {
    expect(leavesBetween(2, 2)).toEqual([]);
  });
});

describe("leafPose", () => {
  test("at rest, lays the leaves up to the open spread on the left", () => {
    expect([0, 1, 2, 3].map((leaf) => leafPose(leaf, 4, 1, undefined).turned)).toEqual([
      1, 1, 0, 0,
    ]);
  });

  test("at rest, puts the leaf nearest the open pages on top of each side", () => {
    const depth = (leaf: number) => leafPose(leaf, 4, 1, undefined).depth;
    expect(depth(1)).toBeGreaterThan(depth(0));
    expect(depth(2)).toBeGreaterThan(depth(3));
  });

  test("turns a leaf forward from the right to the left", () => {
    const pose = leafPose(2, 4, 1, { leaves: [2], dir: 1, progress: 0.25 });
    expect(pose).toMatchObject({ turned: 0.25, isTurning: true });
  });

  test("turns a leaf back from the left to the right", () => {
    const pose = leafPose(1, 4, 1, { leaves: [1], dir: -1, progress: 0.25 });
    expect(pose).toMatchObject({ turned: 0.75, isTurning: true });
  });

  test("keeps a turning leaf over every leaf at rest", () => {
    const turn = { leaves: [2], dir: 1 as const, progress: 0.5 };
    const turning = leafPose(2, 4, 1, turn).depth;
    for (const leaf of [0, 1, 3]) {
      expect(turning).toBeGreaterThan(leafPose(leaf, 4, 1, turn).depth);
    }
  });

  test("during a turn, leaves the others where the turn leaves from", () => {
    const turn = { leaves: [2, 3], dir: 1 as const, progress: 0.4 };
    expect(leafPose(1, 5, 1, turn).turned).toBe(1);
    expect(leafPose(4, 5, 1, turn).turned).toBe(0);
  });

  test("of several turning leaves, shows the first to lift until upright and the last after", () => {
    const depths = (progress: number) =>
      [1, 2, 3].map((leaf) => leafPose(leaf, 4, 0, { leaves: [1, 2, 3], dir: 1, progress }).depth);
    const [first, , last] = depths(0.2);
    expect(first).toBeGreaterThan(last ?? 0);
    const [firstAfter, , lastAfter] = depths(0.8);
    expect(lastAfter).toBeGreaterThan(firstAfter ?? 0);
  });
});
