import { describe, expect, test } from "bun:test";

import {
  clampZoom,
  pan,
  screenToWorld,
  UNLIMITED_ZOOM,
  worldToScreen,
  zoomAbout,
  type CameraState,
  type ZoomLimits,
} from "../src/camera-math.js";

const CAMERA: CameraState = { x: 40, y: -25, zoom: 2 };
const LIMITS: ZoomLimits = { min: 0.5, max: 4 };

describe("where the world shows", () => {
  test("scales a world point by the zoom, then moves it by the offset", () => {
    expect(worldToScreen(CAMERA, { x: 10, y: 5 })).toEqual({ x: 60, y: -15 });
  });

  test("puts the world's origin at the offset", () => {
    expect(worldToScreen(CAMERA, { x: 0, y: 0 })).toEqual({ x: 40, y: -25 });
  });

  test("takes a screen point back to the world point it came from", () => {
    const world = { x: -13.5, y: 220 };
    const back = screenToWorld(CAMERA, worldToScreen(CAMERA, world));
    expect(back.x).toBeCloseTo(world.x);
    expect(back.y).toBeCloseTo(world.y);
  });
});

describe("panning", () => {
  test("moves the origin by the distance on screen and keeps the zoom", () => {
    expect(pan(CAMERA, 15, -5)).toEqual({ x: 55, y: -30, zoom: 2 });
  });

  test("carries a world point the same distance across the screen, whatever the zoom", () => {
    const point = { x: 7, y: 9 };
    const before = worldToScreen(CAMERA, point);
    const after = worldToScreen(pan(CAMERA, 30, 12), point);
    expect(after).toEqual({ x: before.x + 30, y: before.y + 12 });
  });

  test("leaves the camera it was given as it was", () => {
    pan(CAMERA, 100, 100);
    expect(CAMERA).toEqual({ x: 40, y: -25, zoom: 2 });
  });
});

describe("keeping a zoom in its limits", () => {
  test("lets a zoom inside the limits through", () => {
    expect(clampZoom(1.5, LIMITS)).toBe(1.5);
  });

  test("stops a zoom at the least and at the most", () => {
    expect(clampZoom(0.1, LIMITS)).toBe(0.5);
    expect(clampZoom(9, LIMITS)).toBe(4);
  });

  test("limits nothing when it is given no limits", () => {
    expect(clampZoom(0.0001)).toBe(0.0001);
    expect(clampZoom(1e9)).toBe(1e9);
    expect(clampZoom(1e9, UNLIMITED_ZOOM)).toBe(1e9);
  });
});

describe("zooming about a point", () => {
  const anchor = { x: 300, y: 180 };

  test("keeps the world point under the anchor where it is, zooming in", () => {
    const under = screenToWorld(CAMERA, anchor);
    const zoomed = zoomAbout(CAMERA, anchor, 1.5, LIMITS);
    expect(zoomed.zoom).toBe(3);
    const now = worldToScreen(zoomed, under);
    expect(now.x).toBeCloseTo(anchor.x);
    expect(now.y).toBeCloseTo(anchor.y);
  });

  test("keeps the world point under the anchor where it is, zooming out", () => {
    const under = screenToWorld(CAMERA, anchor);
    const now = worldToScreen(zoomAbout(CAMERA, anchor, 0.4, LIMITS), under);
    expect(now.x).toBeCloseTo(anchor.x);
    expect(now.y).toBeCloseTo(anchor.y);
  });

  test("stops at a limit and still keeps the anchor", () => {
    const under = screenToWorld(CAMERA, anchor);
    const zoomed = zoomAbout(CAMERA, anchor, 100, LIMITS);
    expect(zoomed.zoom).toBe(4);
    const now = worldToScreen(zoomed, under);
    expect(now.x).toBeCloseTo(anchor.x);
    expect(now.y).toBeCloseTo(anchor.y);
  });

  test("does not move a camera already at the limit it is zoomed toward", () => {
    const atMost: CameraState = { x: 12, y: 34, zoom: 4 };
    expect(zoomAbout(atMost, anchor, 2, LIMITS)).toEqual(atMost);
  });

  test("changes nothing for a factor of one", () => {
    expect(zoomAbout(CAMERA, anchor, 1, LIMITS)).toEqual(CAMERA);
  });

  test("zooms as far as it is asked when it is given no limits", () => {
    expect(zoomAbout(CAMERA, anchor, 1000).zoom).toBe(2000);
    expect(zoomAbout(CAMERA, anchor, 0.001).zoom).toBeCloseTo(0.002);
  });
});
