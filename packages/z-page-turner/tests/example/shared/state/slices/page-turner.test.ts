import { describe, expect, test } from "bun:test";
import { createExampleStore } from "z-packages-example-helper";

import { createPageTurnerSlice } from "../../../../../example/shared/state/slices/page-turner.js";
import { DEFAULT_OPTIONS } from "../../../../../src/options.js";

describe("the page turner's slice", () => {
  test("starts at the package's own defaults", () => {
    const { shape, duration, fanGap } = DEFAULT_OPTIONS.turnAnimation;
    expect(createExampleStore(createPageTurnerSlice).getState().pageTurner).toEqual({
      shape,
      duration,
      fanGap,
    });
  });

  test("sets the settings it is given, and leaves the others", () => {
    const store = createExampleStore(createPageTurnerSlice);
    store.getState().setPageTurner({ shape: "peel", duration: 1200 });
    expect(store.getState().pageTurner).toEqual({
      shape: "peel",
      duration: 1200,
      fanGap: DEFAULT_OPTIONS.turnAnimation.fanGap,
    });
  });

  test("tells a subscriber of the settings only when one changes", () => {
    const store = createExampleStore(createPageTurnerSlice);
    let heard = 0;
    store.subscribe(
      (state) => state.pageTurner,
      () => {
        heard += 1;
      }
    );
    store.getState().setPageTurner({ fanGap: 0.4 });
    store.getState().setPageTurner({ fanGap: 0.4 });
    expect(heard).toBe(1);
  });
});
