import { describe, expect, test } from "bun:test";

import {
  hasDragged,
  isDoubleTap,
  isTap,
  pansWith,
  takesPress,
  tapToHold,
  type Tap,
} from "../src/press.js";

const DOWN = { x: 100, y: 100 };

describe("which presses pan", () => {
  test("a finger and a pen always may, whatever the button says", () => {
    for (const buttons of ["left", "left-and-middle", "any"] as const) {
      expect(pansWith("touch", 0, buttons)).toBe(true);
      expect(pansWith("pen", 2, buttons)).toBe(true);
    }
  });

  test("a mouse pans with its left button only, unless told otherwise", () => {
    expect(pansWith("mouse", 0)).toBe(true);
    expect(pansWith("mouse", 1)).toBe(false);
    expect(pansWith("mouse", 2)).toBe(false);
  });

  test("a mouse pans with its middle button too where both are named", () => {
    expect(pansWith("mouse", 0, "left-and-middle")).toBe(true);
    expect(pansWith("mouse", 1, "left-and-middle")).toBe(true);
    expect(pansWith("mouse", 2, "left-and-middle")).toBe(false);
  });

  test("a mouse pans with any button where any is named", () => {
    expect(pansWith("mouse", 2, "any")).toBe(true);
    expect(pansWith("mouse", 4, "any")).toBe(true);
  });
});

describe("when a press becomes a drag", () => {
  test("is at its first move when no distance is given", () => {
    expect(hasDragged(DOWN, { x: 100.5, y: 100 })).toBe(true);
  });

  test("is never while it has not moved", () => {
    expect(hasDragged(DOWN, DOWN)).toBe(false);
    expect(hasDragged(DOWN, DOWN, 0)).toBe(false);
  });

  test("waits for the distance it is given, measured any way round", () => {
    expect(hasDragged(DOWN, { x: 103, y: 100 }, 4)).toBe(false);
    expect(hasDragged(DOWN, { x: 104, y: 100 }, 4)).toBe(true);
    expect(hasDragged(DOWN, { x: 97, y: 96 }, 5)).toBe(true);
    expect(hasDragged(DOWN, { x: 102, y: 102 }, 5)).toBe(false);
  });
});

describe("whether a press let go was a tap", () => {
  test("is one within four pixels of where it went down", () => {
    expect(isTap(DOWN, { x: 102, y: 102 })).toBe(true);
    expect(isTap(DOWN, { x: 104, y: 100 })).toBe(false);
  });

  test("takes the distance it is given", () => {
    expect(isTap(DOWN, { x: 104, y: 100 }, 5)).toBe(true);
    expect(isTap(DOWN, { x: 105, y: 100 }, 5)).toBe(false);
  });
});

describe("whether a tap doubles the one before", () => {
  const first: Tap = { at: DOWN, time: 1000 };

  test("does, soon after and near it", () => {
    expect(isDoubleTap({ at: { x: 110, y: 105 }, time: 1200 }, first)).toBe(true);
  });

  test("does not once too long has passed", () => {
    expect(isDoubleTap({ at: DOWN, time: 1300 }, first)).toBe(false);
    expect(isDoubleTap({ at: DOWN, time: 1299 }, first)).toBe(true);
  });

  test("does not when it lands too far away", () => {
    expect(isDoubleTap({ at: { x: 124, y: 100 }, time: 1100 }, first)).toBe(false);
    expect(isDoubleTap({ at: { x: 123, y: 100 }, time: 1100 }, first)).toBe(true);
  });

  test("does not with no tap before it", () => {
    expect(isDoubleTap(first, undefined)).toBe(false);
  });

  test("takes the time and the distance it is given", () => {
    const later: Tap = { at: { x: 140, y: 100 }, time: 1450 };
    expect(isDoubleTap(later, first)).toBe(false);
    expect(isDoubleTap(later, first, { doubleTapMs: 500, doubleTapPx: 50 })).toBe(true);
  });

  test("keeps a single tap for the next, and nothing after a double, so a third is a single", () => {
    const second: Tap = { at: DOWN, time: 1100 };
    expect(tapToHold(first, false)).toBe(first);
    expect(tapToHold(second, true)).toBeUndefined();
    const third: Tap = { at: DOWN, time: 1200 };
    expect(isDoubleTap(third, tapToHold(second, isDoubleTap(second, first)))).toBe(false);
  });
});

describe("whether the canvas takes a press", () => {
  const onCanvas = { pointerType: "mouse", button: 0, isOnControl: false };
  const onControl = { ...onCanvas, isOnControl: true };

  test("takes one on the canvas by a button that pans", () => {
    expect(takesPress(onCanvas)).toBe(true);
    expect(takesPress({ ...onCanvas, button: 2 })).toBe(false);
    expect(takesPress({ ...onCanvas, button: 2 }, { panButtons: "any" })).toBe(true);
  });

  test("leaves one on a control alone unless told to take it", () => {
    expect(takesPress(onControl)).toBe(false);
    expect(takesPress(onControl, { controls: "leave" })).toBe(false);
    expect(takesPress(onControl, { controls: "take" })).toBe(true);
  });

  test("takes one on a control only by a button that pans", () => {
    expect(takesPress({ ...onControl, button: 1 }, { controls: "take" })).toBe(false);
    expect(takesPress({ ...onControl, pointerType: "touch" }, { controls: "take" })).toBe(true);
  });
});
