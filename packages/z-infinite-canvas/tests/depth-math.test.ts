import { describe, expect, test } from "bun:test";

import {
  clampTravel,
  layerToScreen,
  panDepth,
  scaleAt,
  screenToLayer,
  travelForZoom,
  travelToward,
  type DepthState,
} from "../src/depth-math.js";

const SIZE = { width: 800, height: 600 };
const CAMERA: DepthState = { x: 120, y: -40, travel: 0 };
/** Layers nearer than the focal plane, on it, and farther. */
const DISTANCES = [0.25, 0.5, 1, 2, 8];

describe("where a layer shows", () => {
  test("shows a world unit as a screen pixel on the focal plane, a unit ahead, and larger nearer", () => {
    expect(scaleAt(1)).toBe(1);
    expect(scaleAt(0.5)).toBe(2);
    expect(scaleAt(4)).toBe(0.25);
  });

  test("puts the camera's point at the middle of the view at every depth", () => {
    for (const distance of DISTANCES) {
      expect(layerToScreen(CAMERA, SIZE, { x: 120, y: -40 }, distance)).toEqual({ x: 400, y: 300 });
    }
  });

  test("takes a screen point back to the point of the layer it came from", () => {
    const point = { x: 131.5, y: 7 };
    for (const distance of DISTANCES) {
      const back = screenToLayer(
        CAMERA,
        SIZE,
        layerToScreen(CAMERA, SIZE, point, distance),
        distance
      );
      expect(back.x).toBeCloseTo(point.x);
      expect(back.y).toBeCloseTo(point.y);
    }
  });
});

describe("panning with depth", () => {
  test("moves the focal plane with the pointer, nearer layers more and farther ones less", () => {
    const point = { x: 200, y: 50 };
    const moved = panDepth(CAMERA, 30, -10);
    const shift = (distance: number): number =>
      layerToScreen(moved, SIZE, point, distance).x -
      layerToScreen(CAMERA, SIZE, point, distance).x;
    expect(shift(1)).toBeCloseTo(30);
    expect(shift(0.5)).toBeCloseTo(60);
    expect(shift(2)).toBeCloseTo(15);
  });

  test("keeps how far the camera has travelled, and leaves the camera it was given as it was", () => {
    expect(panDepth(CAMERA, 30, -10)).toEqual({ x: 90, y: -30, travel: 0 });
    expect(CAMERA).toEqual({ x: 120, y: -40, travel: 0 });
  });
});

describe("travelling toward a point", () => {
  const anchor = { x: 650, y: 120 };

  test("keeps what is under the anchor under it at every depth, travelling in or back", () => {
    for (const forward of [0.3, -0.6]) {
      const moved = travelToward(CAMERA, SIZE, anchor, forward);
      expect(moved.travel).toBeCloseTo(forward);
      for (const distance of DISTANCES) {
        const under = screenToLayer(CAMERA, SIZE, anchor, distance);
        // The layer is nearer, or farther, by as far as the camera travelled.
        const now = layerToScreen(moved, SIZE, under, distance - forward);
        expect(now.x).toBeCloseTo(anchor.x);
        expect(now.y).toBeCloseTo(anchor.y);
      }
    }
  });

  test("grows the focal plane by a zoom's factor for that zoom's worth of travel", () => {
    for (const factor of [2, 1.25, 0.5]) {
      const forward = travelForZoom(factor);
      expect(scaleAt(1 - forward)).toBeCloseTo(factor);
    }
    expect(travelForZoom(1)).toBe(0);
  });

  test("stops at the range and still keeps the anchor", () => {
    const moved = travelToward(CAMERA, SIZE, anchor, 5, 0.5);
    expect(moved.travel).toBe(0.5);
    const under = screenToLayer(CAMERA, SIZE, anchor, 2);
    const now = layerToScreen(moved, SIZE, under, 1.5);
    expect(now.x).toBeCloseTo(anchor.x);
    expect(now.y).toBeCloseTo(anchor.y);
  });

  test("does not move a camera already at the end of its range", () => {
    const atEnd: DepthState = { x: 3, y: 4, travel: -12 };
    expect(travelToward(atEnd, SIZE, anchor, -1, 12)).toEqual(atEnd);
  });

  test("goes straight ahead from the middle of the view", () => {
    const moved = travelToward(CAMERA, SIZE, { x: 400, y: 300 }, 0.4);
    expect(moved).toEqual({ x: 120, y: -40, travel: 0.4 });
  });
});

describe("keeping travel in its range", () => {
  test("stops it the same distance either way", () => {
    expect(clampTravel(20, 12)).toBe(12);
    expect(clampTravel(-20, 12)).toBe(-12);
    expect(clampTravel(3, 12)).toBe(3);
  });

  test("limits nothing when it is given no range", () => {
    expect(clampTravel(1e6)).toBe(1e6);
    expect(clampTravel(-1e6)).toBe(-1e6);
  });
});
