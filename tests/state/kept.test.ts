import { describe, expect, test } from "bun:test";

import { clearEarlier, fitted, withEarlier } from "../../src/state/kept.js";
import { createExplorerStore } from "../../src/state/store.js";
import { memoryStorage } from "./memory-storage.js";

describe("what was kept, laid over what is held", () => {
  const held = { lamp: { glow: 1, isLit: false, tone: "warm" }, setGlow: () => {} };

  test("takes a kept value where one of its kind is held, at any depth", () => {
    expect(fitted(held, { lamp: { glow: 4, isLit: true } }).lamp).toEqual({
      glow: 4,
      isLit: true,
      tone: "warm",
    });
  });

  test("leaves a value whose kept one is of another kind, and adds nothing not held", () => {
    expect(fitted(held, { lamp: { glow: "bright", hue: 20 }, bell: { rings: 2 } })).toEqual(held);
  });

  test("never replaces an action", () => {
    expect(fitted(held, { setGlow: "gone" }).setGlow).toBe(held.setGlow);
  });

  test("is what is held when nothing readable was kept", () => {
    expect(fitted(held, null)).toBe(held);
  });
});

describe("what the knob panels kept before the store", () => {
  const earlier = {
    "knobs:z-page-turner": JSON.stringify({ "turnAnimation.shape": "peel" }),
    "knobs:z-infinite-canvas": JSON.stringify({
      kind: "depth",
      keys: false,
      "keys.panPx": 120,
      "wheel.eventMostPx": "50",
      "fit.padding": "wide",
    }),
    "knobs:api-reader": JSON.stringify({ fires: false }),
    "knobs:knobs": JSON.stringify({ ringing: true, colour: "rose" }),
    "knobs:z-password-gen": "not json",
  };

  test("is read into each package's slice, by where each knob's key went", () => {
    const start = createExplorerStore(memoryStorage()).getState();
    const state = withEarlier(start, memoryStorage(earlier));
    expect(state.pageTurner.shape).toBe("peel");
    expect(state.infiniteCanvas.kind).toBe("depth");
    expect(state.infiniteCanvas.keys).toEqual({ isOn: false, panPx: 120 });
    expect(state.infiniteCanvas.wheel.eventMostPx).toBe(50);
    expect(state.apiReader.tags.fires).toBe(false);
    expect(state.knobs).toEqual({ ...start.knobs, isRinging: true, colour: "rose" });
  });

  test("leaves a setting whose kept value does not fit, and a package whose values cannot be read", () => {
    const start = createExplorerStore(memoryStorage()).getState();
    const state = withEarlier(start, memoryStorage(earlier));
    expect(state.infiniteCanvas.fit.padding).toBe(start.infiniteCanvas.fit.padding);
    expect(state.passwordGen).toEqual(start.passwordGen);
  });

  test("is cleared for every package, and nothing else is", () => {
    const storage = memoryStorage({ ...earlier, other: "stays" });
    clearEarlier(storage);
    expect(storage.all()).toEqual({ other: "stays" });
  });
});

describe("the explorer's store, kept", () => {
  test("keeps every slice's fields, and no action", () => {
    const storage = memoryStorage();
    const store = createExplorerStore(storage);
    store.getState().setPageTurner({ duration: 1200 });
    const kept = JSON.parse(storage.all()["explorer:examples"] ?? "{}") as {
      state: Record<string, unknown>;
    };
    expect(kept.state["pageTurner"]).toEqual({ ...store.getState().pageTurner, duration: 1200 });
    expect(Object.keys(kept.state).some((name) => name.startsWith("set"))).toBe(false);
  });

  test("starts the next time from what it kept, its actions still there", () => {
    const storage = memoryStorage();
    createExplorerStore(storage).getState().setPasswordGen({ length: 40 });
    const next = createExplorerStore(storage).getState();
    expect(next.passwordGen.length).toBe(40);
    next.setPasswordGen({ length: 12 });
    expect(createExplorerStore(storage).getState().passwordGen.length).toBe(12);
  });

  test("reads once what the panels kept, keeps it as its own, and clears theirs", () => {
    const storage = memoryStorage({
      "knobs:z-page-turner": JSON.stringify({ "turnAnimation.shape": "peel" }),
    });
    expect(createExplorerStore(storage).getState().pageTurner.shape).toBe("peel");
    expect(Object.keys(storage.all())).toEqual(["explorer:examples"]);
    expect(createExplorerStore(storage).getState().pageTurner.shape).toBe("peel");
  });

  test("does not read what the panels kept once it has kept something of its own", () => {
    const storage = memoryStorage();
    createExplorerStore(storage).getState().setPageTurner({ shape: "arc", duration: 900 });
    storage.setItem("knobs:z-page-turner", JSON.stringify({ "turnAnimation.shape": "peel" }));
    expect(createExplorerStore(storage).getState().pageTurner.shape).toBe("arc");
    expect(storage.all()["knobs:z-page-turner"]).toBeUndefined();
  });
});
