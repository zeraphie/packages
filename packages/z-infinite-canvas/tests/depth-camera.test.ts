import { describe, expect, test } from "bun:test";

import { DepthCamera } from "../src/depth-camera.js";
import { layerToScreen, screenToLayer, type DepthState } from "../src/depth-math.js";
import type { WheelInput } from "../src/wheel.js";
import { TestClock } from "./clock.js";

const VIEW = { width: 800, height: 600 };
const AT = { x: 650, y: 120 };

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

describe("a depth camera", () => {
  test("starts at the world's origin, not yet travelled, or where it is told", () => {
    expect(new DepthCamera(new TestClock()).current).toEqual({ x: 0, y: 0, travel: 0 });
    const start: DepthState = { x: 1, y: 2, travel: 0.5 };
    expect(new DepthCamera(new TestClock(), {}, start).current).toBe(start);
  });

  test("pans against the drag, so the focal plane follows the pointer", () => {
    const camera = new DepthCamera(new TestClock());
    camera.panBy(30, -10);
    expect(camera.current).toEqual({ x: -30, y: 10, travel: 0 });
  });

  test("zooms by travelling toward what is under the pointer, keeping it there", () => {
    const camera = new DepthCamera(new TestClock());
    const under = screenToLayer(camera.current, VIEW, AT, 2);
    camera.zoomAt(AT, 2, VIEW);
    expect(camera.current.travel).toBeCloseTo(0.5);
    const now = layerToScreen(camera.current, VIEW, under, 1.5);
    expect(now.x).toBeCloseTo(AT.x);
    expect(now.y).toBeCloseTo(AT.y);
  });

  test("travels no further than its range, either way", () => {
    const camera = new DepthCamera(new TestClock(), { travelRange: 0.25 });
    camera.zoomAt(AT, 100, VIEW);
    expect(camera.current.travel).toBe(0.25);
    camera.zoomAt(AT, 0.01, VIEW);
    expect(camera.current.travel).toBe(-0.25);
  });

  test("takes a step of a pinch: a pan, then a travel about the point between the fingers", () => {
    const camera = new DepthCamera(new TestClock());
    camera.pinch({ anchor: { x: 400, y: 300 }, factor: 2, dx: 10, dy: 20 }, VIEW);
    expect(camera.current).toEqual({ x: -10, y: -20, travel: 0.5 });
  });

  test("tells each listener of each place it comes to", () => {
    const camera = new DepthCamera(new TestClock());
    const heard: DepthState[] = [];
    camera.onChange((state) => heard.push(state));
    camera.panBy(1, 1);
    expect(heard).toEqual([{ x: -1, y: -1, travel: 0 }]);
  });
});

describe("a scroll on a depth camera", () => {
  test("is left to the page when no mode is set", () => {
    const camera = new DepthCamera(new TestClock());
    expect(camera.scroll(scroll({ deltaY: -100 }), VIEW, AT)).toBe(false);
  });

  test("travels at once when it takes no time", () => {
    const camera = new DepthCamera(new TestClock(), { wheel: { mode: "zoom" } });
    expect(camera.scroll(scroll({ deltaY: -100 }), VIEW, AT)).toBe(true);
    expect(camera.current.travel).toBeCloseTo(0.5);
  });

  test("eases there over frames when it is given a time, a run of scrolls adding up", () => {
    const clock = new TestClock();
    const camera = new DepthCamera(clock, { wheel: { mode: "zoom", smoothMs: 200 } });
    camera.scroll(scroll({ deltaY: -100 }), VIEW, AT);
    expect(camera.current.travel).toBe(0);
    clock.tick(0);
    clock.tick(16);
    expect(camera.current.travel).toBeGreaterThan(0);
    expect(camera.current.travel).toBeLessThan(0.5);
    camera.scroll(scroll({ deltaY: -100 }), VIEW, AT);
    clock.run(32);
    expect(camera.current.travel).toBeCloseTo(1, 2);
  });

  test("flies no further than its range", () => {
    const clock = new TestClock();
    const camera = new DepthCamera(clock, {
      travelRange: 0.3,
      wheel: { mode: "zoom", smoothMs: 200 },
    });
    camera.scroll(scroll({ deltaY: -400 }), VIEW, AT);
    clock.run();
    expect(camera.current.travel).toBeCloseTo(0.3, 2);
  });

  test("pans where a plain scroll pans", () => {
    const camera = new DepthCamera(new TestClock(), { wheel: { mode: "zoom-with-ctrl-else-pan" } });
    camera.scroll(scroll({ deltaX: 30, deltaY: 50 }), VIEW, AT);
    expect(camera.current).toEqual({ x: 30, y: 50, travel: 0 });
  });
});

describe("letting go of a drag on a depth camera", () => {
  test("carries on the way it was thrown and comes to rest, without travelling", () => {
    const clock = new TestClock();
    const camera = new DepthCamera(clock, { coast: { slowing: "spring" } });
    camera.release({ x: 1, y: 0 });
    expect(clock.run()).toBeLessThan(2000);
    expect(camera.current.x).toBeLessThan(-50);
    expect(camera.current.travel).toBe(0);
  });

  test("stops where it is held, and stays put with no carry-on in the options", () => {
    const clock = new TestClock();
    const camera = new DepthCamera(clock, { coast: { slowing: "friction" } });
    camera.release({ x: 1, y: 0 });
    clock.tick(0);
    clock.tick(16);
    const held = camera.current;
    camera.hold();
    clock.run(32);
    expect(camera.current).toBe(held);
    const still = new DepthCamera(clock);
    still.release({ x: 1, y: 0 });
    expect(clock.isWaiting).toBe(false);
  });
});

describe("a step of zoom on a depth camera", () => {
  test("travels about the view's middle by the options' step, 1.25 when they give none", () => {
    const camera = new DepthCamera(new TestClock());
    camera.zoomBy(1, VIEW);
    expect(camera.current).toEqual({ x: 0, y: 0, travel: 1 - 1 / 1.25 });
    const wide = new DepthCamera(new TestClock(), { zoomStep: 2 });
    wide.zoomBy(1, VIEW);
    expect(wide.current.travel).toBeCloseTo(0.5);
  });
});
