import { describe, expect, test } from "bun:test";
import { createExampleStore } from "z-packages-example-helper";

import {
  createInfiniteCanvasSlice,
  startingSettings,
} from "../../../../../example/shared/state/slices/infinite-canvas.js";

describe("the canvas demo's slice", () => {
  test("starts at the settings the demo starts with", () => {
    expect(createExampleStore(createInfiniteCanvasSlice).getState().infiniteCanvas).toEqual(
      startingSettings()
    );
  });

  test("changes what a change sets, at any depth, and leaves the rest", () => {
    const store = createExampleStore(createInfiniteCanvasSlice);
    store.getState().setInfiniteCanvas((settings) => {
      settings.kind = "depth";
      settings.wheel.mode = "none";
    });
    expect(store.getState().infiniteCanvas).toEqual({
      ...startingSettings(),
      kind: "depth",
      wheel: { ...startingSettings().wheel, mode: "none" },
    });
  });

  test("keeps the settings it held before a change as they were", () => {
    const store = createExampleStore(createInfiniteCanvasSlice);
    const before = store.getState().infiniteCanvas;
    store.getState().setInfiniteCanvas((settings) => {
      settings.fit.padding = 64;
    });
    expect(before.fit.padding).toBe(startingSettings().fit.padding);
    expect(store.getState().infiniteCanvas.fit.padding).toBe(64);
  });
});
