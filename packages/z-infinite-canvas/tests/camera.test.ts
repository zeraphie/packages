import { describe, expect, test } from "bun:test";

import { Camera } from "../src/camera.js";
import type { CameraState } from "../src/camera-math.js";
import type { WorldRect } from "../src/geometry.js";
import type { WheelInput } from "../src/wheel.js";
import { TestClock } from "./clock.js";

const VIEW = { width: 800, height: 600 };
const BOX: WorldRect = { left: 100, top: 50, right: 500, bottom: 150 };
const AT = { x: 300, y: 200 };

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

describe("a camera as it is made", () => {
  test("looks at the world's origin at a zoom of 1, or where it is told", () => {
    expect(new Camera(new TestClock()).current).toEqual({ x: 0, y: 0, zoom: 1 });
    const start: CameraState = { x: 5, y: 6, zoom: 2 };
    expect(new Camera(new TestClock(), {}, start).current).toBe(start);
  });
});

describe("moving a camera by hand", () => {
  test("pans by a distance on screen", () => {
    const camera = new Camera(new TestClock());
    camera.panBy(30, -10);
    expect(camera.current).toEqual({ x: 30, y: -10, zoom: 1 });
  });

  test("zooms about a point, keeping what is under it there", () => {
    const camera = new Camera(new TestClock());
    const under = camera.toWorld(AT);
    camera.zoomAt(AT, 2);
    expect(camera.current.zoom).toBe(2);
    expect(camera.toScreen(under)).toEqual(AT);
  });

  test("stays inside its limits", () => {
    const camera = new Camera(new TestClock(), { limits: { min: 0.5, max: 4 } });
    camera.zoomAt(AT, 100);
    expect(camera.current.zoom).toBe(4);
    camera.zoomAt(AT, 0.001);
    expect(camera.current.zoom).toBe(0.5);
  });

  test("takes new options from then on", () => {
    const camera = new Camera(new TestClock());
    camera.options = { limits: { min: 1, max: 2 } };
    camera.zoomAt(AT, 10);
    expect(camera.current.zoom).toBe(2);
  });

  test("takes a step of a pinch: a pan, then a zoom about the point between the fingers", () => {
    const camera = new Camera(new TestClock());
    camera.pinch({ anchor: AT, factor: 2, dx: 10, dy: 20 });
    expect(camera.current).toEqual({ x: -280, y: -160, zoom: 2 });
  });

  test("tells each listener of each place it comes to, until it stops listening", () => {
    const camera = new Camera(new TestClock());
    const heard: CameraState[] = [];
    const stop = camera.onChange((state) => heard.push(state));
    camera.panBy(1, 1);
    camera.zoomAt(AT, 2);
    stop();
    camera.panBy(1, 1);
    expect(heard).toHaveLength(2);
    expect(heard[1]?.zoom).toBe(2);
  });
});

describe("a scroll on a camera", () => {
  test("is left to the page when no mode is set", () => {
    const camera = new Camera(new TestClock());
    expect(camera.scroll(scroll({ deltaY: -100 }), VIEW, AT)).toBe(false);
    expect(camera.current.zoom).toBe(1);
  });

  test("zooms about the pointer at once when it takes no time", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, { wheel: { mode: "zoom" } });
    const under = camera.toWorld(AT);
    expect(camera.scroll(scroll({ deltaY: -100 }), VIEW, AT)).toBe(true);
    expect(camera.current.zoom).toBeCloseTo(2);
    expect(camera.toScreen(under).x).toBeCloseTo(AT.x);
    expect(clock.isWaiting).toBe(false);
  });

  test("is left to the page without Ctrl where only Ctrl zooms, and taken with it", () => {
    const camera = new Camera(new TestClock(), { wheel: { mode: "zoom-with-ctrl" } });
    expect(camera.scroll(scroll({ deltaY: -100 }), VIEW, AT)).toBe(false);
    expect(camera.scroll(scroll({ deltaY: -100, ctrlKey: true }), VIEW, AT)).toBe(true);
    expect(camera.current.zoom).toBeCloseTo(2);
  });

  test("pans where a plain scroll pans", () => {
    const camera = new Camera(new TestClock(), { wheel: { mode: "zoom-with-ctrl-else-pan" } });
    camera.scroll(scroll({ deltaX: 30, deltaY: 50 }), VIEW, AT);
    expect(camera.current).toEqual({ x: -30, y: -50, zoom: 1 });
  });

  test("eases to its zoom over frames when it is given a time, keeping the pointer's point", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, { wheel: { mode: "zoom", smoothMs: 200 } });
    const under = camera.toWorld(AT);
    camera.scroll(scroll({ deltaY: -100 }), VIEW, AT);
    expect(camera.current.zoom).toBe(1);
    clock.tick(0);
    clock.tick(16);
    expect(camera.current.zoom).toBeGreaterThan(1);
    expect(camera.current.zoom).toBeLessThan(2);
    expect(clock.run(32)).toBeLessThan(2000);
    expect(camera.current.zoom).toBeCloseTo(2, 2);
    expect(camera.toScreen(under).x).toBeCloseTo(AT.x, 1);
  });

  test("adds a run of scrolls up into one flight", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, { wheel: { mode: "zoom", smoothMs: 200 } });
    camera.scroll(scroll({ deltaY: -100 }), VIEW, AT);
    clock.tick(0);
    clock.tick(16);
    camera.scroll(scroll({ deltaY: -100 }), VIEW, AT);
    clock.run(32);
    expect(camera.current.zoom).toBeCloseTo(4, 2);
  });

  test("flies no further than its limits", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, {
      limits: { min: 0.5, max: 3 },
      wheel: { mode: "zoom", smoothMs: 200 },
    });
    camera.scroll(scroll({ deltaY: -400 }), VIEW, AT);
    clock.run();
    expect(camera.current.zoom).toBeCloseTo(3, 2);
  });

  test("is there at once when less motion is asked for", () => {
    const clock = new TestClock();
    clock.isReduced = true;
    const camera = new Camera(clock, { wheel: { mode: "zoom", smoothMs: 200 } });
    camera.scroll(scroll({ deltaY: -100 }), VIEW, AT);
    expect(camera.current.zoom).toBeCloseTo(2);
    expect(clock.isWaiting).toBe(false);
  });
});

describe("letting go of a drag", () => {
  test("stays put with no carry-on in the options", () => {
    const clock = new TestClock();
    const camera = new Camera(clock);
    camera.release({ x: 2, y: 0 });
    expect(clock.isWaiting).toBe(false);
  });

  test("carries on the way it was thrown and comes to rest", () => {
    for (const slowing of ["spring", "friction"] as const) {
      const clock = new TestClock();
      const camera = new Camera(clock, { coast: { slowing } });
      camera.release({ x: 1, y: -0.5 });
      expect(clock.run()).toBeLessThan(2000);
      expect(camera.current.x).toBeGreaterThan(50);
      expect(camera.current.y).toBeLessThan(-25);
      expect(camera.current.zoom).toBe(1);
    }
  });

  test("stops where it is held", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, { coast: { slowing: "spring" } });
    camera.release({ x: 1, y: 0 });
    clock.tick(0);
    clock.tick(16);
    clock.tick(32);
    const held = camera.current;
    camera.hold();
    clock.run(48);
    expect(camera.current).toBe(held);
  });

  test("stays put when less motion is asked for", () => {
    const clock = new TestClock();
    clock.isReduced = true;
    const camera = new Camera(clock, { coast: { slowing: "spring" } });
    camera.release({ x: 1, y: 0 });
    expect(clock.isWaiting).toBe(false);
  });
});

describe("sending a camera somewhere", () => {
  test("goes at once when the options give a glide no time", () => {
    const clock = new TestClock();
    const camera = new Camera(clock);
    camera.fit(VIEW, BOX);
    expect(camera.current.zoom).toBe(2);
    expect(clock.isWaiting).toBe(false);
  });

  test("glides there over the options' time", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, { glide: { ms: 600 } });
    camera.fit(VIEW, BOX);
    clock.tick(0);
    clock.tick(300);
    expect(camera.current.zoom).toBeGreaterThan(1);
    expect(camera.current.zoom).toBeLessThan(2);
    clock.tick(600);
    expect(camera.current).toEqual(camera.fitted(VIEW, BOX));
    expect(clock.isWaiting).toBe(false);
  });

  test("goes at once when less motion is asked for", () => {
    const clock = new TestClock();
    clock.isReduced = true;
    const camera = new Camera(clock, { glide: { ms: 600 } });
    camera.fit(VIEW, BOX);
    expect(camera.current.zoom).toBe(2);
  });

  test("gives up its glide when it is panned by hand", () => {
    const clock = new TestClock();
    const camera = new Camera(clock, { glide: { ms: 600 } });
    camera.fit(VIEW, BOX);
    clock.tick(0);
    clock.tick(100);
    camera.panBy(5, 5);
    const dragged = camera.current;
    clock.tick(200);
    clock.tick(600);
    expect(camera.current).toBe(dragged);
  });

  test("fits by the options' fit, inside its own limits", () => {
    const camera = new Camera(new TestClock(), {
      limits: { min: 0.1, max: 1.5 },
      fit: { padding: 50 },
    });
    camera.fit(VIEW, BOX);
    expect(camera.current.zoom).toBe(1.5);
    const roomy = new Camera(new TestClock(), { fit: { padding: 50 } });
    roomy.fit(VIEW, BOX);
    expect(roomy.current.zoom).toBe(1.75);
  });

  test("centres on a point at the zoom it has", () => {
    const camera = new Camera(new TestClock(), {}, { x: 0, y: 0, zoom: 2 });
    camera.centreOn({ x: 70, y: -20 }, VIEW);
    expect(camera.current.zoom).toBe(2);
    expect(camera.toScreen({ x: 70, y: -20 })).toEqual({ x: 400, y: 300 });
  });

  test("brings a box into view by the least move, and stays put when it already is", () => {
    const camera = new Camera(new TestClock(), { intoView: { margin: 16 } });
    camera.bringIntoView(VIEW, BOX);
    expect(camera.current).toEqual({ x: 0, y: 0, zoom: 1 });
    camera.bringIntoView(VIEW, { left: 700, top: 100, right: 900, bottom: 200 });
    expect(camera.current).toEqual({ x: -116, y: 0, zoom: 1 });
  });

  test("zooms a step in or out about the view's middle", () => {
    const camera = new Camera(new TestClock());
    const under = camera.toWorld({ x: 400, y: 300 });
    camera.zoomBy(1, VIEW);
    expect(camera.current.zoom).toBe(1.25);
    expect(camera.toScreen(under)).toEqual({ x: 400, y: 300 });
    camera.zoomBy(-2, VIEW);
    expect(camera.current.zoom).toBeCloseTo(0.8);
    const wide = new Camera(new TestClock(), { zoomStep: 2 });
    wide.zoomBy(1, VIEW);
    expect(wide.current.zoom).toBe(2);
  });

  test("says what part of the world it shows", () => {
    const camera = new Camera(new TestClock(), {}, { x: 100, y: 50, zoom: 2 });
    expect(camera.visible(VIEW)).toEqual({ left: -50, top: -25, right: 350, bottom: 275 });
  });
});
