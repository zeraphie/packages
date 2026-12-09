import { describe, expect, test } from "bun:test";

import { frameFor } from "../../src/utils/bench-camera.js";

const CELL = { width: 100, height: 115 };

describe("frameFor", () => {
  test("centres on the boxes and fits the side with the least room", () => {
    const frame = frameFor(
      [
        { x: 0, y: 0, ...CELL },
        { x: 100, y: 0, ...CELL },
      ],
      { width: 1920, height: 1080 }
    );
    expect(frame.x).toBe(50);
    expect(frame.y).toBe(0);
    // Height is the tighter side: (1080 - 2 * 64) / 115.
    expect(frame.zoom).toBeCloseTo(952 / 115, 5);
  });

  test("keeps a smaller margin on a small window, and sits short of filling it by the share", () => {
    const frame = frameFor([{ x: 0, y: 0, ...CELL }], { width: 390, height: 844 }, 0.78);
    // A 35px margin, 9% of 390, and the width is the tighter side.
    expect(frame.zoom).toBeCloseTo(((390 - 70) / 100) * 0.78, 5);
  });

  test("keeps a given centre in the middle, fitting the side that reaches furthest from it", () => {
    const frame = frameFor(
      [
        { x: 0, y: 0, ...CELL },
        { x: 100, y: 0, ...CELL },
      ],
      { width: 1920, height: 1080 },
      1,
      { x: 0, y: 0 }
    );
    expect([frame.x, frame.y]).toEqual([0, 0]);
    // 150 to the right of the centre, so 300 across: still the height, 115, is the tighter side.
    expect(frame.zoom).toBeCloseTo(Math.min((1920 - 128) / 300, (1080 - 128) / 115), 5);
  });

  test("looks at the world's origin, unzoomed, when there is nothing to frame", () => {
    expect(frameFor([], { width: 800, height: 600 })).toEqual({ x: 0, y: 0, zoom: 1 });
  });
});
