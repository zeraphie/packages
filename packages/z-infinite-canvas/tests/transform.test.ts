import { describe, expect, test } from "bun:test";

import { cellOf, splitByCell, withinCell } from "../src/cells.js";
import { layerToScreen } from "../src/depth-math.js";
import { cssTransform, layerCamera, svgTransform } from "../src/transform.js";

const VIEW = { width: 800, height: 600 };

describe("a flat camera written down", () => {
  test("is a move then a scale in CSS, in pixels and unrounded", () => {
    expect(cssTransform({ x: 12.5, y: -30, zoom: 1.5 })).toBe(
      "translate(12.5px, -30px) scale(1.5)"
    );
  });

  test("is a move then a scale for an SVG group, in its own units", () => {
    expect(svgTransform({ x: 12.5, y: -30, zoom: 1.5 })).toBe("translate(12.5 -30) scale(1.5)");
  });
});

describe("the flat camera a layer is seen through", () => {
  test("has the focal plane at the view's middle at a scale of 1", () => {
    expect(layerCamera({ x: 0, y: 0, travel: 0 }, VIEW, 1)).toEqual({ x: 400, y: 300, zoom: 1 });
  });

  test("shows a far layer smaller and a near one larger", () => {
    expect(layerCamera({ x: 0, y: 0, travel: 0 }, VIEW, 2)?.zoom).toBe(0.5);
    expect(layerCamera({ x: 0, y: 0, travel: 0.5 }, VIEW, 1)?.zoom).toBe(2);
  });

  test("puts a point of the layer where the depth maths puts it", () => {
    const camera = { x: 40, y: -10, travel: 0.25 };
    const seen = layerCamera(camera, VIEW, 2);
    const point = { x: 30, y: 70 };
    const direct = layerToScreen(camera, VIEW, point, 1.75);
    expect(seen).toBeDefined();
    expect((seen?.x ?? 0) + point.x * (seen?.zoom ?? 0)).toBeCloseTo(direct.x);
    expect((seen?.y ?? 0) + point.y * (seen?.zoom ?? 0)).toBeCloseTo(direct.y);
  });

  test("is none for a layer the camera has reached, or come nearer than asked", () => {
    expect(layerCamera({ x: 0, y: 0, travel: 1 }, VIEW, 1)).toBeUndefined();
    expect(layerCamera({ x: 0, y: 0, travel: 2 }, VIEW, 1)).toBeUndefined();
    expect(layerCamera({ x: 0, y: 0, travel: 0.96 }, VIEW, 1, 0.05)).toBeUndefined();
    expect(layerCamera({ x: 0, y: 0, travel: 0.9 }, VIEW, 1, 0.05)).toBeDefined();
  });
});

describe("a far place in cells", () => {
  test("falls in the cell it sits in, counted down past the origin", () => {
    expect(cellOf(250, 100)).toBe(2);
    expect(cellOf(0, 100)).toBe(0);
    expect(cellOf(-1, 100)).toBe(-1);
  });

  test("sits inside its cell from 0 up to the cell's size", () => {
    expect(withinCell(250, 100)).toBe(50);
    expect(withinCell(-1, 100)).toBe(99);
    expect(withinCell(300, 100)).toBe(0);
  });

  test("splits both ways, and the parts add back up", () => {
    const point = { x: 1_000_000_037.5, y: -420.25 };
    const { cell, within } = splitByCell(point, 64);
    expect(cell.x * 64 + within.x).toBe(point.x);
    expect(cell.y * 64 + within.y).toBe(point.y);
    expect(within.x).toBeLessThan(64);
    expect(within.y).toBeGreaterThanOrEqual(0);
  });
});
