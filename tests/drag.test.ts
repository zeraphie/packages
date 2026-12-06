import { describe, expect, test } from "bun:test";

import {
  dirForCorner,
  dragProgress,
  dragTurned,
  fallsOn,
  leanAt,
  speedOnward,
  startLean,
  type DragPoint,
  type TurnGeometry,
} from "../src/drag.js";
import { OVER_THE_TOP } from "../src/leaves.js";

describe("dirForCorner", () => {
  test("turns from the corner beside the spine on a spread", () => {
    expect(dirForCorner("tr", 2)).toBe(1);
    expect(dirForCorner("br", 2)).toBe(1);
    expect(dirForCorner("tl", 2)).toBe(-1);
    expect(dirForCorner("bl", 2)).toBe(-1);
  });

  test("turns from the bottom or top in notepad mode", () => {
    expect(dirForCorner("bl", 1)).toBe(1);
    expect(dirForCorner("tl", 1)).toBe(-1);
  });
});

describe("dragProgress", () => {
  const spread = { isSpread: true, dir: 1 as const, left: 100, top: 0, width: 600, height: 800 };

  test("rides the leaf's edge around the spine", () => {
    expect(dragProgress(spread, 700, 0)).toBe(0);
    expect(dragProgress(spread, 400, 0)).toBeCloseTo(0.5, 12);
    expect(dragProgress(spread, 100, 0)).toBeCloseTo(1, 12);
  });

  test("clamps a pointer past the physical edge onto the arc", () => {
    expect(dragProgress(spread, 1000, 0)).toBe(0);
    expect(dragProgress(spread, -500, 0)).toBeCloseTo(1, 12);
  });

  test("mirrors for a backward turn", () => {
    const back = { ...spread, dir: -1 as const };
    expect(dragProgress(back, 100, 0)).toBe(0);
    expect(dragProgress(back, 700, 0)).toBeCloseTo(1, 12);
  });

  test("swings over the top edge in notepad mode", () => {
    const pad = { isSpread: false, dir: 1 as const, left: 0, top: 50, width: 600, height: 800 };
    expect(dragProgress(pad, 0, 850)).toBe(0);
    expect(dragProgress(pad, 0, 50)).toBeCloseTo(0.5, 12);
  });
});

describe("dragTurned", () => {
  const spread = { isSpread: true, dir: 1 as const, left: 100, top: 0, width: 600, height: 800 };
  const pad = { isSpread: false, dir: 1 as const, left: 0, top: 100, width: 600, height: 800 };

  test("on a spread, says how far over the leaf lies whichever way it is turning", () => {
    expect(dragTurned(spread, 700, 0, "arc")).toBe(0);
    expect(dragTurned(spread, 100, 0, "arc")).toBeCloseTo(1, 12);
    expect(dragTurned({ ...spread, dir: -1 }, 700, 0, "arc")).toBeCloseTo(0, 12);
    expect(dragTurned({ ...spread, dir: -1 }, 100, 0, "arc")).toBeCloseTo(1, 12);
  });

  test("on one page, takes the leaf from the bottom to upright at the top edge", () => {
    expect(dragTurned(pad, 0, 900, "arc")).toBe(0);
    expect(dragTurned(pad, 0, 100, "arc")).toBeCloseTo(OVER_THE_TOP / 2, 12);
  });

  test("on one page, takes it no further than flat above the book", () => {
    expect(dragTurned(pad, 0, -700, "arc")).toBeCloseTo(OVER_THE_TOP, 12);
    expect(dragTurned(pad, 0, -5000, "arc")).toBeCloseTo(OVER_THE_TOP, 12);
  });

  test("on one page, reads the same whichever way the leaf is turning", () => {
    expect(dragTurned({ ...pad, dir: -1 }, 0, 100, "arc")).toBeCloseTo(OVER_THE_TOP / 2, 12);
  });

  test("an arc follows the angle, so a quarter of the way across is a third of the turn", () => {
    expect(dragTurned(spread, 550, 0, "arc")).toBeCloseTo(1 / 3, 12);
  });

  test("a peel follows the pointer straight across, so a quarter across is a quarter", () => {
    expect(dragTurned(spread, 700, 0, "peel")).toBe(0);
    expect(dragTurned(spread, 550, 0, "peel")).toBeCloseTo(0.25, 12);
    expect(dragTurned(spread, 100, 0, "peel")).toBe(1);
  });

  test("a peel on one page follows the pointer up, no further than flat above the book", () => {
    expect(dragTurned(pad, 0, 500, "peel")).toBeCloseTo(OVER_THE_TOP / 4, 12);
    expect(dragTurned(pad, 0, -5000, "peel")).toBeCloseTo(OVER_THE_TOP, 12);
  });
});

describe("the lean of a dragged leaf", () => {
  /** The lean after a drag passes through each point in turn. */
  const dragged = (dir: 1 | -1, points: readonly number[], turnOverPast = 0.5) =>
    points.reduce((lean, point) => leanAt(lean, point, turnOverPast), startLean(dir));

  test("starts as a turn forward from the right, and its mirror from the left", () => {
    expect(startLean(1)).toEqual({ isMirrored: false, far: 0 });
    expect(startLean(-1)).toEqual({ isMirrored: true, far: 1 });
  });

  test("keeps its shape while the drag goes on", () => {
    expect(dragged(1, [0.2, 0.6, 0.9]).isMirrored).toBe(false);
  });

  test("keeps its shape when it comes back from short of the threshold", () => {
    expect(dragged(1, [0.2, 0.45, 0.1]).isMirrored).toBe(false);
  });

  test("turns over when it comes back from past the threshold", () => {
    expect(dragged(1, [0.3, 0.6, 0.5])).toEqual({ isMirrored: true, far: 0.5 });
  });

  test("does not turn over on a wobble", () => {
    expect(dragged(1, [0.6, 0.58]).isMirrored).toBe(false);
  });

  test("turns back over when it goes most of the way back and comes forward again", () => {
    expect(dragged(1, [0.6, 0.5, 0.3, 0.4])).toEqual({ isMirrored: false, far: 0.4 });
  });

  test("does the same from the left, in a mirror", () => {
    expect(dragged(-1, [0.8, 0.4, 0.5])).toEqual({ isMirrored: false, far: 0.5 });
    expect(dragged(-1, [0.8, 0.6, 0.9]).isMirrored).toBe(true);
  });

  test("takes its threshold from the option", () => {
    expect(dragged(1, [0.6, 0.5], 0.7).isMirrored).toBe(false);
    expect(dragged(1, [0.75, 0.6], 0.7).isMirrored).toBe(true);
  });
});

describe("letting go", () => {
  const page = (dir: 1 | -1): TurnGeometry => ({
    isSpread: false,
    dir,
    left: 0,
    top: 0,
    width: 400,
    height: 600,
  });
  const spread = (dir: 1 | -1): TurnGeometry => ({ ...page(dir), isSpread: true, width: 800 });
  /** A slow drag: one point a second, so never a flick. */
  const slow = (...places: [number, number][]): DragPoint[] =>
    places.map(([x, y], index) => ({ x, y, t: index * 1000 }));

  test("on one page, falls on once the pointer is half the book's height above the bottom corner", () => {
    expect(fallsOn(page(1), slow([380, 590], [380, 280]), 0.4)).toBe(true);
    expect(fallsOn(page(1), slow([380, 590], [380, 300]), 0.4)).toBe(false);
  });

  test("on one page, falls on once the pointer is half the book's height below the top corner", () => {
    expect(fallsOn(page(-1), slow([380, 10], [380, 320]), 0.4)).toBe(true);
    expect(fallsOn(page(-1), slow([380, 10], [380, 300]), 0.4)).toBe(false);
  });

  test("on a spread, falls on once the pointer is past the spine", () => {
    expect(fallsOn(spread(1), slow([780, 590], [390, 590]), 0.4)).toBe(true);
    expect(fallsOn(spread(1), slow([780, 590], [410, 590]), 0.4)).toBe(false);
    expect(fallsOn(spread(-1), slow([20, 590], [410, 590]), 0.4)).toBe(true);
  });

  test("falls on short of halfway when flicked the turn's way", () => {
    const flick: DragPoint[] = [
      { x: 380, y: 590, t: 0 },
      { x: 380, y: 560, t: 1000 },
      { x: 380, y: 500, t: 1060 },
    ];
    expect(fallsOn(page(1), flick, 0.4)).toBe(true);
    expect(fallsOn(page(1), flick, 2)).toBe(false);
  });

  test("falls back when flicked the other way, short of halfway", () => {
    const back: DragPoint[] = [
      { x: 380, y: 590, t: 0 },
      { x: 380, y: 400, t: 1000 },
      { x: 380, y: 500, t: 1060 },
    ];
    expect(fallsOn(page(1), back, 0.4)).toBe(false);
  });

  test("takes the speed from the last moves only", () => {
    const points: DragPoint[] = [
      { x: 780, y: 0, t: 0 },
      { x: 500, y: 0, t: 50 },
      { x: 500, y: 0, t: 1000 },
      { x: 480, y: 0, t: 1050 },
    ];
    expect(speedOnward(spread(1), points)).toBeCloseTo(20 / 50, 9);
  });

  test("has no speed with one point", () => {
    expect(speedOnward(page(1), [{ x: 0, y: 0, t: 0 }])).toBe(0);
  });
});
