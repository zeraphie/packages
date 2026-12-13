import { describe, expect, test } from "bun:test";

import { createApiReaderSlice } from "../../packages/api-reader/example/shared/state/slices/api-reader.js";
import { createKnobsSlice } from "../../packages/knobs/example/shared/state/slices/knobs.js";
import { createBrowserSnifferSlice } from "../../packages/z-browser-sniffer/example/shared/state/slices/browser-sniffer.js";
import { createInfiniteCanvasSlice } from "../../packages/z-infinite-canvas/example/shared/state/slices/infinite-canvas.js";
import { createExampleStore } from "../../packages/z-packages-example-helper/src/store.js";
import { createPageTurnerSlice } from "../../packages/z-page-turner/example/shared/state/slices/page-turner.js";
import { createPasswordGenSlice } from "../../packages/z-password-gen/example/shared/state/slices/password-gen.js";
import { createExplorerStore } from "../../src/state/store.js";
import { memoryStorage } from "./memory-storage.js";

/** The names each package's slice holds when it is a store of its own. */
const ALONE = [
  createExampleStore(createApiReaderSlice),
  createExampleStore(createKnobsSlice),
  createExampleStore(createBrowserSnifferSlice),
  createExampleStore(createInfiniteCanvasSlice),
  createExampleStore(createPageTurnerSlice),
  createExampleStore(createPasswordGenSlice),
].map((store) => Object.keys(store.getState()));

describe("the explorer's store", () => {
  test("holds every package's slice, each as it starts alone", () => {
    const state = createExplorerStore(memoryStorage()).getState();
    expect(Object.keys(state).toSorted()).toEqual(ALONE.flat().toSorted());
    expect(state.pageTurner).toEqual(
      createExampleStore(createPageTurnerSlice).getState().pageTurner
    );
  });

  test("has no name two slices both hold, so none writes over another", () => {
    const names = ALONE.flat();
    expect(new Set(names).size).toBe(names.length);
  });

  test("changes one package's slice through its own action, and no other's", () => {
    const store = createExplorerStore(memoryStorage());
    const before = store.getState();
    before.setPageTurner({ duration: 1200 });
    before.setInfiniteCanvas((settings) => {
      settings.kind = "depth";
    });
    const after = store.getState();
    expect(after.pageTurner.duration).toBe(1200);
    expect(after.infiniteCanvas.kind).toBe("depth");
    expect(after.passwordGen).toBe(before.passwordGen);
    expect(after.knobs).toBe(before.knobs);
  });

  test("tells a subscriber of one package's slice only when that slice changes", () => {
    const store = createExplorerStore(memoryStorage());
    let heard = 0;
    store.subscribe(
      (state) => state.passwordGen,
      () => {
        heard += 1;
      }
    );
    store.getState().setPageTurner({ fanGap: 0.4 });
    expect(heard).toBe(0);
    store.getState().setPasswordGen({ length: 24 });
    expect(heard).toBe(1);
  });
});
