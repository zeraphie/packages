import { describe, expect, test } from "bun:test";

import { Camera } from "../src/camera.js";
import type { CameraState } from "../src/camera-math.js";
import { isOutOfView, KeptViews, resized } from "../src/views.js";
import { TestClock } from "./clock.js";

const CAMERA: CameraState = { x: 10, y: 20, zoom: 2 };
const SHOWN = { left: 0, top: 0, right: 100, bottom: 100 };

describe("a camera whose view changed size", () => {
  test("is the same camera to keep the top left, which is so when nothing is named", () => {
    const wider = { width: 1000, height: 600 };
    expect(resized(CAMERA, { width: 800, height: 600 }, wider)).toBe(CAMERA);
    expect(resized(CAMERA, { width: 800, height: 600 }, wider, "top-left")).toBe(CAMERA);
  });

  test("moves by half the change to keep the middle", () => {
    const next = resized(
      CAMERA,
      { width: 800, height: 600 },
      { width: 1000, height: 500 },
      "centre"
    );
    expect(next).toEqual({ x: 110, y: -30, zoom: 2 });
  });

  test("is the same camera when the size did not change", () => {
    const same = { width: 800, height: 600 };
    expect(resized(CAMERA, same, { ...same }, "centre")).toBe(CAMERA);
  });
});

describe("whether the content is out of view", () => {
  test("is in view while any of it shows", () => {
    expect(isOutOfView(SHOWN, { left: 90, top: 90, right: 200, bottom: 200 })).toBe(false);
    expect(isOutOfView(SHOWN, { left: -500, top: -500, right: 500, bottom: 500 })).toBe(false);
    expect(isOutOfView(SHOWN, { left: 40, top: 40, right: 60, bottom: 60 })).toBe(false);
  });

  test("is out of view off any side", () => {
    expect(isOutOfView(SHOWN, { left: 150, top: 0, right: 200, bottom: 50 })).toBe(true);
    expect(isOutOfView(SHOWN, { left: -200, top: 0, right: -150, bottom: 50 })).toBe(true);
    expect(isOutOfView(SHOWN, { left: 0, top: 150, right: 50, bottom: 200 })).toBe(true);
    expect(isOutOfView(SHOWN, { left: 0, top: -200, right: 50, bottom: -150 })).toBe(true);
  });

  test("is out of view when it only touches the edge", () => {
    expect(isOutOfView(SHOWN, { left: 100, top: 0, right: 200, bottom: 50 })).toBe(true);
  });
});

describe("a view kept for each key", () => {
  test("puts a key not shown before at its first view, or leaves the camera be", () => {
    const camera = new Camera(new TestClock());
    const views = new KeptViews<string>(camera);
    expect(views.show("a", () => CAMERA)).toBe(false);
    expect(camera.current).toBe(CAMERA);
    expect(views.show("b")).toBe(false);
    expect(camera.current).toBe(CAMERA);
    expect(views.current).toBe("b");
  });

  test("finds each key again as it was left", () => {
    const camera = new Camera(new TestClock());
    const views = new KeptViews<string>(camera);
    views.show("a");
    camera.panBy(50, 0);
    const leftA = camera.current;
    views.show("b", () => CAMERA);
    camera.zoomAt({ x: 0, y: 0 }, 2);
    const leftB = camera.current;
    expect(views.show("a")).toBe(true);
    expect(camera.current).toBe(leftA);
    expect(views.show("b", () => ({ x: 0, y: 0, zoom: 1 }))).toBe(true);
    expect(camera.current).toBe(leftB);
  });

  test("keeps views in what it is handed", () => {
    const store = new Map<number, CameraState>([[7, CAMERA]]);
    const camera = new Camera(new TestClock());
    const views = new KeptViews<number>(camera, store);
    expect(views.show(7)).toBe(true);
    expect(camera.current).toBe(CAMERA);
    camera.panBy(1, 1);
    views.keep();
    expect(store.get(7)).toBe(camera.current);
  });

  test("keeps nothing before a key is shown", () => {
    const store = new Map<string, CameraState>();
    new KeptViews<string>(new Camera(new TestClock()), store).keep();
    expect(store.size).toBe(0);
  });
});
