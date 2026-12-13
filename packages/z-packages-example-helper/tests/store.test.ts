import { afterEach, describe, expect, test } from "bun:test";

import {
  createExampleStore,
  exampleStore,
  offerExampleStore,
  type ExampleSlice,
} from "../src/store.js";

const STORE = Symbol.for("z-packages-example-helper:example-store");

interface LampSlice {
  readonly lamp: { readonly isLit: boolean; readonly glow: number };
  setGlow(glow: number): void;
}

const createLampSlice: ExampleSlice<LampSlice> = (set) => ({
  lamp: { isLit: false, glow: 1 },
  setGlow: (glow) =>
    set((state) => {
      state.lamp.glow = glow;
    }),
});

interface BellSlice {
  readonly bell: { readonly rings: number };
}

afterEach(() => {
  delete (globalThis as Record<symbol, unknown>)[STORE];
});

describe("an example's own store", () => {
  test("holds its slice, and changes it through the slice's actions", () => {
    const store = createExampleStore(createLampSlice);
    const before = store.getState().lamp;
    store.getState().setGlow(4);
    expect(store.getState().lamp).toEqual({ isLit: false, glow: 4 });
    expect(before).toEqual({ isLit: false, glow: 1 });
  });

  test("tells a subscriber of the part it selects, and only when that changes", () => {
    const store = createExampleStore(createLampSlice);
    const heard: number[] = [];
    store.subscribe(
      (state) => state.lamp.glow,
      (glow) => heard.push(glow)
    );
    store.getState().setGlow(2);
    store.getState().setGlow(2);
    expect(heard).toEqual([2]);
  });
});

describe("the store an example is handed", () => {
  test("is one of its own when no page offers a store, new each time", () => {
    const first = exampleStore(createLampSlice);
    first.getState().setGlow(7);
    expect(exampleStore(createLampSlice).getState().lamp.glow).toBe(1);
  });

  test("is the store a page offers, so two examples share what one of them sets", () => {
    const page = createExampleStore<LampSlice & BellSlice>((...slice) => ({
      ...createLampSlice(...(slice as unknown as Parameters<typeof createLampSlice>)),
      bell: { rings: 0 },
    }));
    offerExampleStore(page);
    exampleStore(createLampSlice).getState().setGlow(9);
    expect(exampleStore(createLampSlice).getState().lamp.glow).toBe(9);
    expect(page.getState().bell.rings).toBe(0);
  });
});
