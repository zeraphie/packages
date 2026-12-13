import { describe, expect, test } from "bun:test";
import { createExampleStore } from "z-packages-example-helper";

import {
  createKnobsSlice,
  STARTING_LOOK,
} from "../../../../../example/shared/state/slices/knobs.js";

describe("the knobs example's slice", () => {
  test("starts at the look the beacon starts with", () => {
    expect(createExampleStore(createKnobsSlice).getState().knobs).toEqual(STARTING_LOOK);
  });

  test("sets the part of the look it is given, and leaves the rest", () => {
    const store = createExampleStore(createKnobsSlice);
    store.getState().setKnobs({ shape: "square", spin: 45 });
    expect(store.getState().knobs).toEqual({ ...STARTING_LOOK, shape: "square", spin: 45 });
    expect(STARTING_LOOK.shape).toBe("hex");
  });
});
