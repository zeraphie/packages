import { describe, expect, test } from "bun:test";

import {
  pan,
  screenToWorld,
  worldToScreen,
  zoomAbout,
  type CameraState,
} from "../src/camera-math.js";
import type { Point } from "../src/geometry.js";
import { pinchAs, pinchStep } from "../src/pinch.js";

describe("a step of a pinch", () => {
  test("zooms by how much further apart the fingers are", () => {
    const step = pinchStep(
      [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
      [
        { x: 50, y: 100 },
        { x: 250, y: 100 },
      ]
    );
    expect(step.factor).toBe(2);
    expect(step.anchor).toEqual({ x: 150, y: 100 });
    expect(step.dx).toBe(0);
    expect(step.dy).toBe(0);
  });

  test("zooms out as the fingers close", () => {
    const step = pinchStep(
      [
        { x: 0, y: 0 },
        { x: 0, y: 200 },
      ],
      [
        { x: 0, y: 50 },
        { x: 0, y: 150 },
      ]
    );
    expect(step.factor).toBe(0.5);
  });

  test("pans by how far the point between the fingers moved, and zooms about where it is now", () => {
    const step = pinchStep(
      [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
      [
        { x: 130, y: 140 },
        { x: 230, y: 140 },
      ]
    );
    expect(step.factor).toBe(1);
    expect(step.dx).toBe(30);
    expect(step.dy).toBe(40);
    expect(step.anchor).toEqual({ x: 180, y: 140 });
  });

  test("only pans for fingers that started on the same spot", () => {
    const step = pinchStep(
      [
        { x: 100, y: 100 },
        { x: 100, y: 100 },
      ],
      [
        { x: 100, y: 100 },
        { x: 160, y: 100 },
      ]
    );
    expect(step.factor).toBe(1);
    expect(step.dx).toBe(30);
  });

  test("keeps the world under both fingers under them, panned then zoomed, when they do not turn", () => {
    const camera: CameraState = { x: 20, y: -10, zoom: 1.5 };
    const prev: [Point, Point] = [
      { x: 100, y: 100 },
      { x: 300, y: 200 },
    ];
    const next: [Point, Point] = [
      { x: 80, y: 95 },
      { x: 380, y: 245 },
    ];
    const under = prev.map((finger) => screenToWorld(camera, finger));
    const step = pinchStep(prev, next);
    const moved = zoomAbout(pan(camera, step.dx, step.dy), step.anchor, step.factor);
    for (const [at, finger] of next.entries()) {
      const now = worldToScreen(moved, under[at]!);
      expect(now.x).toBeCloseTo(finger.x);
      expect(now.y).toBeCloseTo(finger.y);
    }
  });
});

describe("a pinch's step as a mode takes it", () => {
  const step = { anchor: { x: 10, y: 20 }, factor: 1.5, dx: 4, dy: -6 };

  test("is nothing when two fingers do nothing, which is so when no mode is named", () => {
    expect(pinchAs(step, "none")).toBeUndefined();
    expect(pinchAs(step)).toBeUndefined();
  });

  test("is its zoom alone when two fingers only zoom", () => {
    expect(pinchAs(step, "zoom")).toEqual({ anchor: { x: 10, y: 20 }, factor: 1.5, dx: 0, dy: 0 });
  });

  test("is all of it when two fingers pan as well", () => {
    expect(pinchAs(step, "pan-and-zoom")).toBe(step);
  });
});
