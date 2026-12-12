import { describe, expect, test } from "bun:test";

import {
  wheelDeltaToPixels,
  wheelIntent,
  wheelZoomFactor,
  type WheelInput,
  type WheelMode,
} from "../src/wheel.js";

const VIEW = { width: 800, height: 600 };

/** A scroll of pixels with no key held, but for what is given. */
function scroll(parts: Partial<WheelInput>): WheelInput {
  return {
    deltaX: 0,
    deltaY: 0,
    deltaMode: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...parts,
  };
}

describe("a scroll's delta in pixels", () => {
  test("is the delta itself when it is reported in pixels", () => {
    expect(wheelDeltaToPixels(37, 0, 600)).toBe(37);
  });

  test("counts a line as 16 pixels, or as what it is given", () => {
    expect(wheelDeltaToPixels(3, 1, 600)).toBe(48);
    expect(wheelDeltaToPixels(3, 1, 600, 20)).toBe(60);
  });

  test("counts a page as the view's size that way", () => {
    expect(wheelDeltaToPixels(-1, 2, 600)).toBe(-600);
  });
});

describe("the zoom a scroll asks for", () => {
  test("doubles for a hundred pixels up, halves for a hundred down, and is 1 for none", () => {
    expect(wheelZoomFactor(-100)).toBe(2);
    expect(wheelZoomFactor(100)).toBe(0.5);
    expect(wheelZoomFactor(0)).toBe(1);
  });

  test("undoes itself: the same scroll back returns the zoom", () => {
    expect(wheelZoomFactor(-37) * wheelZoomFactor(37)).toBeCloseTo(1);
  });

  test("zooms faster with fewer pixels to double", () => {
    expect(wheelZoomFactor(-58, { doublingPx: 58 })).toBe(2);
    expect(wheelZoomFactor(-100, { doublingPx: 727 })).toBeCloseTo(1.1, 2);
  });

  test("counts no more of one event than its most, either way", () => {
    const most = { eventMostPx: 20 };
    expect(wheelZoomFactor(-100, most)).toBeCloseTo(2 ** 0.2);
    expect(wheelZoomFactor(100, most)).toBeCloseTo(2 ** -0.2);
    expect(wheelZoomFactor(-10, most)).toBeCloseTo(2 ** 0.1);
  });
});

describe("what a scroll asks of a camera", () => {
  test("is nothing when no mode is given, whatever is held", () => {
    expect(wheelIntent(scroll({ deltaY: -100 }), VIEW)).toEqual({ kind: "none" });
    expect(wheelIntent(scroll({ deltaY: -100, ctrlKey: true }), VIEW)).toEqual({ kind: "none" });
  });

  test("always zooms in the zoom mode", () => {
    const mode: WheelMode = "zoom";
    expect(wheelIntent(scroll({ deltaY: -100 }), VIEW, { mode })).toEqual({
      kind: "zoom",
      factor: 2,
    });
    expect(wheelIntent(scroll({ deltaY: 100, ctrlKey: true }), VIEW, { mode })).toEqual({
      kind: "zoom",
      factor: 0.5,
    });
  });

  for (const mode of ["zoom-with-ctrl", "zoom-with-ctrl-else-pan"] as const) {
    test(`zooms with Ctrl or the command key held, in ${mode}`, () => {
      expect(wheelIntent(scroll({ deltaY: -100, ctrlKey: true }), VIEW, { mode })).toEqual({
        kind: "zoom",
        factor: 2,
      });
      expect(wheelIntent(scroll({ deltaY: -100, metaKey: true }), VIEW, { mode })).toEqual({
        kind: "zoom",
        factor: 2,
      });
    });
  }

  test("leaves a plain scroll alone where only Ctrl zooms", () => {
    const mode: WheelMode = "zoom-with-ctrl";
    expect(wheelIntent(scroll({ deltaY: -100 }), VIEW, { mode })).toEqual({ kind: "none" });
    expect(wheelIntent(scroll({ deltaX: 40, shiftKey: true }), VIEW, { mode })).toEqual({
      kind: "none",
    });
  });

  test("pans against a plain scroll where that pans, both ways at once", () => {
    const mode: WheelMode = "zoom-with-ctrl-else-pan";
    expect(wheelIntent(scroll({ deltaX: 30, deltaY: -50 }), VIEW, { mode })).toEqual({
      kind: "pan",
      dx: -30,
      dy: 50,
    });
  });

  test("turns a wheel's one axis sideways with Shift, where a plain scroll pans", () => {
    const mode: WheelMode = "zoom-with-ctrl-else-pan";
    expect(wheelIntent(scroll({ deltaY: 80, shiftKey: true }), VIEW, { mode })).toEqual({
      kind: "pan",
      dx: -80,
      dy: 0,
    });
    // A scroll that already goes sideways is left as it is.
    expect(wheelIntent(scroll({ deltaX: 25, deltaY: 80, shiftKey: true }), VIEW, { mode })).toEqual(
      {
        kind: "pan",
        dx: -25,
        dy: -80,
      }
    );
  });

  test("reads lines and pages by the view before it zooms or pans", () => {
    expect(
      wheelIntent(scroll({ deltaY: 3, deltaMode: 1 }), VIEW, { mode: "zoom-with-ctrl-else-pan" })
    ).toEqual({ kind: "pan", dx: -0, dy: -48 });
    expect(
      wheelIntent(scroll({ deltaY: -1, deltaMode: 2 }), VIEW, { mode: "zoom", doublingPx: 600 })
    ).toEqual({ kind: "zoom", factor: 2 });
  });

  test("takes the speed and the most an event counts from its options", () => {
    const intent = wheelIntent(scroll({ deltaY: -100 }), VIEW, { mode: "zoom", eventMostPx: 20 });
    expect(intent).toEqual({ kind: "zoom", factor: 2 ** 0.2 });
  });
});
