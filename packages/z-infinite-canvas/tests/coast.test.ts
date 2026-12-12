import { describe, expect, test } from "bun:test";

import { coasted, coastFrom, type Coast, type CoastOptions } from "../src/coast.js";

const WAYS: CoastOptions[] = [{ slowing: "spring" }, { slowing: "friction" }];

/** A coast run to its end in frames, with how far it went and how long it took. */
function run(start: Coast | undefined, stepMs = 16) {
  let coast = start;
  let x = 0;
  let y = 0;
  let frames = 0;
  const steps: number[] = [];
  while (coast !== undefined && frames < 5000) {
    const next = coasted(coast, stepMs);
    x += next.by.x;
    y += next.by.y;
    steps.push(Math.hypot(next.by.x, next.by.y));
    coast = next.coast;
    frames += 1;
  }
  return { x, y, frames, steps, ms: frames * stepMs };
}

describe("carrying on after a drag is let go", () => {
  for (const options of WAYS) {
    const way = options.slowing;

    test(`does not carry on from a slow let go, slowing by ${way}`, () => {
      expect(coastFrom({ x: 0.03, y: 0.03 }, options)).toBeUndefined();
      expect(coastFrom({ x: 0, y: 0 }, options)).toBeUndefined();
      expect(coastFrom({ x: 0.04, y: 0.04 }, options)).toBeDefined();
    });

    test(`goes the way it was thrown and comes to a stop, slowing by ${way}`, () => {
      const went = run(coastFrom({ x: 1, y: -0.5 }, options));
      expect(went.frames).toBeLessThan(5000);
      expect(went.x).toBeGreaterThan(0);
      expect(went.y).toBeLessThan(0);
      expect(went.y / went.x).toBeCloseTo(-0.5, 1);
    });

    test(`starts at the speed it was let go at, slowing by ${way}`, () => {
      const coast = coastFrom({ x: 1, y: 0 }, options);
      const first = coasted(coast as Coast, 1);
      expect(first.by.x).toBeGreaterThan(0.95);
      expect(first.by.x).toBeLessThanOrEqual(1);
    });

    test(`slows all the way, never speeding up, slowing by ${way}`, () => {
      const { steps } = run(coastFrom({ x: 2, y: 1 }, options));
      for (let at = 1; at < steps.length; at += 1) {
        // Arriving closes the last thousandth of a pixel in one step.
        expect(steps[at]!).toBeLessThanOrEqual(steps[at - 1]! + 1e-3);
      }
    });

    test(`goes further the faster it was thrown, slowing by ${way}`, () => {
      const slow = run(coastFrom({ x: 0.5, y: 0 }, options)).x;
      const fast = run(coastFrom({ x: 2, y: 0 }, options)).x;
      expect(fast).toBeGreaterThan(slow * 3);
    });

    test(`goes about as far whatever the gap between frames, slowing by ${way}`, () => {
      const fine = run(coastFrom({ x: 1, y: 0 }, options), 4).x;
      const coarse = run(coastFrom({ x: 1, y: 0 }, options), 32).x;
      expect(Math.abs(fine - coarse) / fine).toBeLessThan(0.1);
    });

    test(`takes the least speed it is given, slowing by ${way}`, () => {
      expect(coastFrom({ x: 0.3, y: 0 }, { ...options, leastSpeed: 0.5 })).toBeUndefined();
      expect(coastFrom({ x: 0.01, y: 0 }, { ...options, leastSpeed: 0 })).toBeDefined();
    });
  }

  test("a spring rests half its smoothing time's worth of its speed away", () => {
    const went = run(coastFrom({ x: 1, y: 0 }, { slowing: "spring", smoothMs: 550 }));
    expect(went.x).toBeCloseTo(275, 0);
  });

  test("a spring with more smoothing time goes further", () => {
    const short = run(coastFrom({ x: 1, y: 0 }, { slowing: "spring", smoothMs: 200 })).x;
    const long = run(coastFrom({ x: 1, y: 0 }, { slowing: "spring", smoothMs: 800 })).x;
    expect(long).toBeGreaterThan(short * 3);
  });

  test("friction that keeps more of its speed goes further, and stops at its rest speed", () => {
    const rough = run(coastFrom({ x: 1, y: 0 }, { slowing: "friction", friction: 0.9 }));
    const smooth = run(coastFrom({ x: 1, y: 0 }, { slowing: "friction", friction: 0.98 }));
    expect(smooth.x).toBeGreaterThan(rough.x * 3);
    const early = run(coastFrom({ x: 1, y: 0 }, { slowing: "friction", restSpeed: 0.5 }));
    expect(early.frames).toBeLessThan(smooth.frames);
  });

  test("friction counts a stalled frame as a short one, so the canvas is not thrown", () => {
    const coast = coastFrom({ x: 1, y: 0 }, { slowing: "friction" }) as Coast;
    expect(coasted(coast, 5000).by.x).toBeLessThanOrEqual(64);
  });
});
