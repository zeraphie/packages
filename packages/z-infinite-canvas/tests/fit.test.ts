import { describe, expect, test } from "bun:test";

import { worldToScreen, type CameraState } from "../src/camera-math.js";
import { bringIntoView, centredOn, fitToRect, visibleRect } from "../src/fit.js";
import type { WorldRect } from "../src/geometry.js";

const VIEW = { width: 800, height: 600 };
/** A box wider than it is tall: 400 by 100. */
const WIDE: WorldRect = { left: 100, top: 50, right: 500, bottom: 150 };

/** Where a box's corners show on screen. */
function onScreen(camera: CameraState, rect: WorldRect) {
  const from = worldToScreen(camera, { x: rect.left, y: rect.top });
  const to = worldToScreen(camera, { x: rect.right, y: rect.bottom });
  return { left: from.x, top: from.y, right: to.x, bottom: to.y };
}

describe("fitting a box to a view", () => {
  test("zooms until the box's longer side fills the view, and centres it", () => {
    const camera = fitToRect(VIEW, WIDE);
    expect(camera.zoom).toBe(2);
    expect(onScreen(camera, WIDE)).toEqual({ left: 0, top: 200, right: 800, bottom: 400 });
  });

  test("fits by the height when that is what runs out", () => {
    const tall: WorldRect = { left: 0, top: 0, right: 100, bottom: 300 };
    const camera = fitToRect(VIEW, tall);
    expect(camera.zoom).toBe(2);
    expect(onScreen(camera, tall)).toEqual({ left: 300, top: 0, right: 500, bottom: 600 });
  });

  test("keeps the padding clear all round", () => {
    const camera = fitToRect(VIEW, WIDE, { padding: 50 });
    expect(camera.zoom).toBe(1.75);
    const shown = onScreen(camera, WIDE);
    expect(shown.left).toBe(50);
    expect(shown.right).toBe(750);
  });

  test("zooms in no further than the most, so a small box sits at its own size", () => {
    const camera = fitToRect(VIEW, WIDE, { most: 1 });
    expect(camera.zoom).toBe(1);
    expect(onScreen(camera, WIDE)).toEqual({ left: 200, top: 250, right: 600, bottom: 350 });
  });

  test("stays inside the zoom limits", () => {
    expect(fitToRect(VIEW, WIDE, { limits: { min: 0.1, max: 1.5 } }).zoom).toBe(1.5);
    const huge: WorldRect = { left: 0, top: 0, right: 80_000, bottom: 100 };
    expect(fitToRect(VIEW, huge, { limits: { min: 0.1, max: 8 } }).zoom).toBe(0.1);
  });

  test("fits into the room the clear edges leave, and centres there", () => {
    const camera = fitToRect(VIEW, WIDE, { clear: { left: 200, top: 100 } });
    expect(camera.zoom).toBe(1.5);
    expect(onScreen(camera, WIDE)).toEqual({ left: 200, top: 275, right: 800, bottom: 425 });
  });

  test("takes clear edges and padding together", () => {
    const camera = fitToRect(VIEW, WIDE, { clear: { top: 96, bottom: 112 }, padding: 20 });
    const shown = onScreen(camera, WIDE);
    expect(shown.left).toBe(20);
    expect(shown.right).toBe(780);
    expect((shown.top + shown.bottom) / 2).toBe(96 + (600 - 96 - 112) / 2);
  });

  describe("a box too big to fit at the least zoom", () => {
    const big: WorldRect = { left: 100, top: 50, right: 2100, bottom: 250 };

    test("zooms out no further than the least", () => {
      expect(fitToRect(VIEW, big).zoom).toBe(0.4);
      expect(fitToRect(VIEW, big, { least: 1 }).zoom).toBe(1);
    });

    test("shows its middle unless told otherwise", () => {
      const shown = onScreen(fitToRect(VIEW, big, { least: 1 }), big);
      expect((shown.left + shown.right) / 2).toBe(400);
    });

    test("shows from its top left when told to, past the padding", () => {
      const camera = fitToRect(VIEW, big, { least: 1, padding: 48, whenTooBig: "top-left" });
      const shown = onScreen(camera, big);
      expect(shown.left).toBe(48);
      // The height still fits, so it stays centred that way.
      expect((shown.top + shown.bottom) / 2).toBe(300);
    });

    test("shows its right end when told a right corner, up to the padding", () => {
      for (const whenTooBig of ["top-right", "bottom-right"] as const) {
        const shown = onScreen(fitToRect(VIEW, big, { least: 1, padding: 48, whenTooBig }), big);
        expect(shown.right).toBe(800 - 48);
        expect((shown.top + shown.bottom) / 2).toBe(300);
      }
    });

    test("shows the corner asked for of a box too big both ways", () => {
      const huge: WorldRect = { left: 0, top: 0, right: 4000, bottom: 3000 };
      const at = (whenTooBig: "top-left" | "top-right" | "bottom-left" | "bottom-right") =>
        onScreen(fitToRect(VIEW, huge, { least: 1, whenTooBig }), huge);
      expect(at("top-left")).toMatchObject({ left: 0, top: 0 });
      expect(at("top-right")).toMatchObject({ right: 800, top: 0 });
      expect(at("bottom-left")).toMatchObject({ left: 0, bottom: 600 });
      expect(at("bottom-right")).toMatchObject({ right: 800, bottom: 600 });
    });
  });

  test("puts a box with no size at the room's middle, at a zoom of 1", () => {
    const point: WorldRect = { left: 30, top: 40, right: 30, bottom: 40 };
    const camera = fitToRect(VIEW, point);
    expect(camera.zoom).toBe(1);
    expect(worldToScreen(camera, { x: 30, y: 40 })).toEqual({ x: 400, y: 300 });
  });

  test("still gives a camera when the clear edges leave no room", () => {
    const camera = fitToRect(VIEW, WIDE, { clear: { left: 500, right: 500 } });
    expect(camera.zoom).toBeGreaterThan(0);
    expect(Number.isFinite(camera.x)).toBe(true);
  });
});

describe("centring on a point", () => {
  test("puts the point at the middle of the view at the zoom asked", () => {
    const camera = centredOn({ x: 70, y: -20 }, 3, VIEW);
    expect(camera.zoom).toBe(3);
    expect(worldToScreen(camera, { x: 70, y: -20 })).toEqual({ x: 400, y: 300 });
  });

  test("puts it at the middle of the room the clear edges leave", () => {
    const camera = centredOn({ x: 70, y: -20 }, 3, VIEW, { left: 200, bottom: 100 });
    expect(worldToScreen(camera, { x: 70, y: -20 })).toEqual({ x: 500, y: 250 });
  });
});

describe("the part of the world a camera shows", () => {
  const camera: CameraState = { x: 100, y: 50, zoom: 2 };

  test("runs from the world point at the view's top left to the one at its bottom right", () => {
    expect(visibleRect(camera, VIEW)).toEqual({ left: -50, top: -25, right: 350, bottom: 275 });
  });

  test("leaves out what lies under a covered edge", () => {
    expect(visibleRect(camera, VIEW, { left: 200 })).toEqual({
      left: 50,
      top: -25,
      right: 350,
      bottom: 275,
    });
  });

  test("is what a fit to it shows again", () => {
    const shown = visibleRect(camera, VIEW);
    const again = fitToRect(VIEW, shown);
    expect(again.zoom).toBeCloseTo(camera.zoom);
    expect(again.x).toBeCloseTo(camera.x);
    expect(again.y).toBeCloseTo(camera.y);
  });
});

describe("bringing a box into view", () => {
  const camera: CameraState = { x: 0, y: 0, zoom: 1 };

  test("moves nothing for a box already in view", () => {
    expect(bringIntoView(camera, VIEW, WIDE)).toEqual(camera);
  });

  test("moves the least that shows a box off the right or the bottom", () => {
    const right: WorldRect = { left: 700, top: 100, right: 900, bottom: 200 };
    expect(bringIntoView(camera, VIEW, right)).toEqual({ x: -100, y: 0, zoom: 1 });
    const below: WorldRect = { left: 100, top: 550, right: 200, bottom: 700 };
    expect(bringIntoView(camera, VIEW, below)).toEqual({ x: 0, y: -100, zoom: 1 });
  });

  test("moves the least that shows a box off the left or the top", () => {
    const left: WorldRect = { left: -150, top: 100, right: 50, bottom: 200 };
    expect(bringIntoView(camera, VIEW, left)).toEqual({ x: 150, y: 0, zoom: 1 });
    const above: WorldRect = { left: 100, top: -80, right: 200, bottom: 20 };
    expect(bringIntoView(camera, VIEW, above)).toEqual({ x: 0, y: 80, zoom: 1 });
  });

  test("keeps a margin between the box and the view's edges", () => {
    const right: WorldRect = { left: 700, top: 100, right: 900, bottom: 200 };
    expect(bringIntoView(camera, VIEW, right, { margin: 16 }).x).toBe(-116);
    const near: WorldRect = { left: 5, top: 100, right: 100, bottom: 200 };
    expect(bringIntoView(camera, VIEW, near, { margin: 16 }).x).toBe(11);
  });

  test("keeps clear of a covered edge", () => {
    const under: WorldRect = { left: 50, top: 100, right: 150, bottom: 200 };
    expect(bringIntoView(camera, VIEW, under, { clear: { left: 200 } }).x).toBe(150);
  });

  test("shows a box too big for the room from its top left", () => {
    const big: WorldRect = { left: 300, top: 100, right: 1500, bottom: 200 };
    const moved = bringIntoView(camera, VIEW, big, { margin: 16 });
    expect(onScreen(moved, big).left).toBe(16);
  });

  test("measures the box at the camera's zoom, and keeps the zoom", () => {
    const zoomed: CameraState = { x: 0, y: 0, zoom: 2 };
    const box: WorldRect = { left: 350, top: 100, right: 450, bottom: 200 };
    const moved = bringIntoView(zoomed, VIEW, box);
    expect(moved.zoom).toBe(2);
    expect(onScreen(moved, box).right).toBe(800);
  });
});
