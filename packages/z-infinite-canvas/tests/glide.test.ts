import { describe, expect, test } from "bun:test";

import { screenToWorld, type CameraState } from "../src/camera-math.js";
import { between, eased, glide, glideAt, type Ease, type Glidable } from "../src/glide.js";

const VIEW = { width: 800, height: 600 };
const MIDDLE = { x: 400, y: 300 };
const FROM: CameraState = { x: 0, y: 0, zoom: 1 };
const TO: CameraState = { x: -1200, y: 300, zoom: 4 };
const EASES = ["in-out-cubic", "out-cubic", "out-expo"] as const satisfies Ease[];

/** A camera that only holds where it is, and counts how often it is told. */
class HeldCamera implements Glidable {
  current: CameraState;
  sets = 0;

  constructor(state: CameraState) {
    this.current = state;
  }

  set(next: CameraState): void {
    this.current = next;
    this.sets += 1;
  }
}

function cameraAt(state: CameraState): HeldCamera {
  return new HeldCamera(state);
}

/** A clock of the test's own: it holds the callbacks asked for, and runs them at a time it is given. */
function clock() {
  let waiting: ((time: number) => void)[] = [];
  return {
    frame: (callback: (time: number) => void) => {
      waiting.push(callback);
    },
    /** Runs every callback asked for so far, as one frame at a time. */
    tick(time: number) {
      const due = waiting;
      waiting = [];
      for (const callback of due) {
        callback(time);
      }
    },
    get isWaiting() {
      return waiting.length > 0;
    },
  };
}

describe("how far along an ease is", () => {
  for (const ease of EASES) {
    test(`${ease} starts at nothing and ends at everything`, () => {
      expect(eased(0, ease)).toBe(0);
      expect(eased(1, ease)).toBeCloseTo(1, 12);
    });

    test(`${ease} never goes back on itself`, () => {
      let last = 0;
      for (let t = 0; t <= 1; t += 0.05) {
        const now = eased(t, ease);
        expect(now).toBeGreaterThanOrEqual(last);
        last = now;
      }
    });

    test(`${ease} holds a time outside the glide to its nearer end`, () => {
      expect(eased(-3, ease)).toBe(0);
      expect(eased(7, ease)).toBeCloseTo(1, 12);
    });
  }

  test("is halfway at half its time when it is slow at both ends, and behind before then", () => {
    expect(eased(0.5, "in-out-cubic")).toBe(0.5);
    expect(eased(0.25, "in-out-cubic")).toBeCloseTo(0.0625);
  });

  test("is past halfway at half its time when it starts fast", () => {
    expect(eased(0.5, "out-cubic")).toBeCloseTo(0.875);
    expect(eased(0.5, "out-expo")).toBeGreaterThan(0.9);
  });

  test("is slow at both ends when no ease is named", () => {
    expect(eased(0.25)).toBe(eased(0.25, "in-out-cubic"));
  });

  test("takes an ease of the caller's own", () => {
    const square: Ease = (t) => t * t;
    expect(eased(0.3, square)).toBeCloseTo(0.09);
    expect(eased(1, square)).toBe(1);
  });

  test("hands a caller's ease no time outside the glide", () => {
    const seen: number[] = [];
    const noting: Ease = (t) => {
      seen.push(t);
      return t;
    };
    eased(-2, noting);
    eased(5, noting);
    expect(seen).toEqual([0, 1]);
  });

  test("lets a caller's ease go past the end and come back", () => {
    const over: Ease = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    expect(eased(0.8, over)).toBeGreaterThan(1);
    expect(eased(1, over)).toBe(1);
  });
});

describe("the camera part of the way between two views", () => {
  test("is the first at nothing and the second at everything, exactly", () => {
    expect(between(FROM, TO, VIEW, 0)).toBe(FROM);
    expect(between(FROM, TO, VIEW, 1)).toBe(TO);
  });

  test("has, halfway geometric, the zoom's geometric mean and the midpoint at the view's middle", () => {
    const half = between(FROM, TO, VIEW, 0.5, "geometric");
    expect(half.zoom).toBeCloseTo(2);
    const start = screenToWorld(FROM, MIDDLE);
    const end = screenToWorld(TO, MIDDLE);
    const now = screenToWorld(half, MIDDLE);
    expect(now.x).toBeCloseTo((start.x + end.x) / 2);
    expect(now.y).toBeCloseTo((start.y + end.y) / 2);
  });

  test("goes back the way it came: a share one way is the rest of the way the other", () => {
    const out = between(FROM, TO, VIEW, 0.3, "geometric");
    const back = between(TO, FROM, VIEW, 0.7, "geometric");
    expect(back.zoom).toBeCloseTo(out.zoom);
    expect(back.x).toBeCloseTo(out.x);
    expect(back.y).toBeCloseTo(out.y);
  });

  test("keeps the zoom when only the place changes", () => {
    const aside: CameraState = { x: 500, y: -200, zoom: 1 };
    expect(between(FROM, aside, VIEW, 0.25, "geometric")).toEqual({ x: 125, y: -50, zoom: 1 });
    expect(between(FROM, aside, VIEW, 0.25, "linear")).toEqual({ x: 125, y: -50, zoom: 1 });
  });

  test("moves each of its numbers evenly when linear, as a transform's transition does", () => {
    expect(between(FROM, TO, VIEW, 0.5, "linear")).toEqual({ x: -600, y: 150, zoom: 2.5 });
    expect(between(FROM, TO, VIEW, 0.25, "linear")).toEqual({ x: -300, y: 75, zoom: 1.75 });
  });

  test("is geometric when no interpolation is named", () => {
    expect(between(FROM, TO, VIEW, 0.5)).toEqual(between(FROM, TO, VIEW, 0.5, "geometric"));
  });

  test("is the first at nothing and the second at everything by either interpolation", () => {
    for (const interpolation of ["linear", "geometric"] as const) {
      expect(between(FROM, TO, VIEW, 0, interpolation)).toBe(FROM);
      expect(between(FROM, TO, VIEW, 1, interpolation)).toBe(TO);
    }
  });
});

describe("where a glide is at a moment", () => {
  test("is there at once when it takes no time, or when no time is given", () => {
    expect(glideAt(FROM, TO, VIEW, 0, { ms: 0 })).toBe(TO);
    expect(glideAt(FROM, TO, VIEW, 0)).toBe(TO);
  });

  test("is where it started as it begins, and there once its time is up", () => {
    expect(glideAt(FROM, TO, VIEW, 0, { ms: 600 })).toBe(FROM);
    expect(glideAt(FROM, TO, VIEW, 600, { ms: 600 })).toBe(TO);
    expect(glideAt(FROM, TO, VIEW, 5000, { ms: 600 })).toBe(TO);
  });

  test("keeps the interpolation it is given", () => {
    expect(glideAt(FROM, TO, VIEW, 300, { ms: 600 }).zoom).toBeCloseTo(2);
    expect(glideAt(FROM, TO, VIEW, 300, { ms: 600, interpolation: "linear" }).zoom).toBeCloseTo(
      2.5
    );
  });

  test("goes past its end and back with an ease that overshoots, and still ends there", () => {
    const over: Ease = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    const late = glideAt(FROM, TO, VIEW, 480, { ms: 600, ease: over });
    expect(late.zoom).toBeGreaterThan(TO.zoom);
    expect(glideAt(FROM, TO, VIEW, 600, { ms: 600, ease: over })).toBe(TO);
  });

  test("is further on at the same moment with an ease that starts fast", () => {
    const even = glideAt(FROM, TO, VIEW, 150, { ms: 600 });
    const fast = glideAt(FROM, TO, VIEW, 150, { ms: 600, ease: "out-cubic" });
    expect(fast.zoom).toBeGreaterThan(even.zoom);
  });
});

describe("gliding a camera", () => {
  test("arrives over the frames, then asks for no more", () => {
    const camera = cameraAt(FROM);
    const time = clock();
    glide(
      camera,
      TO,
      VIEW,
      { ms: 600, ease: "in-out-cubic", interpolation: "geometric" },
      time.frame
    );
    time.tick(1000);
    expect(camera.current).toBe(FROM);
    expect(time.isWaiting).toBe(true);
    time.tick(1300);
    expect(camera.current.zoom).toBeCloseTo(2);
    time.tick(1600);
    expect(camera.current).toBe(TO);
    expect(time.isWaiting).toBe(false);
    time.tick(1700);
    expect(camera.sets).toBe(3);
  });

  test("counts its time from its first frame, not from when it was asked for", () => {
    const camera = cameraAt(FROM);
    const { frame, tick } = clock();
    glide(camera, TO, VIEW, { ms: 600, interpolation: "geometric" }, frame);
    tick(90_000);
    tick(90_300);
    expect(camera.current.zoom).toBeCloseTo(2);
  });

  test("stops when something else moves the camera", () => {
    const camera = cameraAt(FROM);
    const { frame, tick } = clock();
    glide(camera, TO, VIEW, { ms: 600 }, frame);
    tick(0);
    tick(200);
    const dragged: CameraState = { x: 5, y: 5, zoom: 1 };
    camera.set(dragged);
    tick(400);
    tick(600);
    expect(camera.current).toBe(dragged);
  });

  test("stops when the function it returned is called", () => {
    const camera = cameraAt(FROM);
    const { frame, tick } = clock();
    const stop = glide(camera, TO, VIEW, { ms: 600 }, frame);
    tick(0);
    tick(200);
    const reached = camera.current;
    stop();
    tick(400);
    expect(camera.current).toBe(reached);
  });

  test("puts the camera there at once when it takes no time, and asks for no frame", () => {
    const camera = cameraAt(FROM);
    const time = clock();
    glide(camera, TO, VIEW, {}, time.frame);
    expect(camera.current).toBe(TO);
    expect(time.isWaiting).toBe(false);
  });
});
