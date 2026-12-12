import { describe, expect, test } from "bun:test";

import { keyIntent, type KeyInput } from "../src/keys.js";

/** A key with nothing held, but for what is given. */
function key(name: string, parts: Partial<KeyInput> = {}): KeyInput {
  return { key: name, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...parts };
}

describe("what a key asks of a camera", () => {
  test("an arrow moves the view its own way, so the world goes the other", () => {
    expect(keyIntent(key("ArrowRight"))).toEqual({ kind: "pan", dx: -80, dy: 0 });
    expect(keyIntent(key("ArrowLeft"))).toEqual({ kind: "pan", dx: 80, dy: 0 });
    expect(keyIntent(key("ArrowDown"))).toEqual({ kind: "pan", dx: 0, dy: -80 });
    expect(keyIntent(key("ArrowUp"))).toEqual({ kind: "pan", dx: 0, dy: 80 });
  });

  test("an arrow goes further with Shift held", () => {
    expect(keyIntent(key("ArrowRight", { shiftKey: true }))).toEqual({
      kind: "pan",
      dx: -320,
      dy: 0,
    });
  });

  test("an arrow goes as far as the options say", () => {
    const options = { panPx: 10, fastPanPx: 50 };
    expect(keyIntent(key("ArrowUp"), options)).toEqual({ kind: "pan", dx: 0, dy: 10 });
    expect(keyIntent(key("ArrowUp", { shiftKey: true }), options)).toEqual({
      kind: "pan",
      dx: 0,
      dy: 50,
    });
  });

  test("plus and equals zoom a step in, minus a step out", () => {
    expect(keyIntent(key("+", { shiftKey: true }))).toEqual({ kind: "zoom", steps: 1 });
    expect(keyIntent(key("="))).toEqual({ kind: "zoom", steps: 1 });
    expect(keyIntent(key("-"))).toEqual({ kind: "zoom", steps: -1 });
  });

  test("0 asks for the whole", () => {
    expect(keyIntent(key("0"))).toEqual({ kind: "whole" });
  });

  test("a key with Ctrl, Alt or the command key held is the browser's", () => {
    expect(keyIntent(key("+", { ctrlKey: true })).kind).toBe("none");
    expect(keyIntent(key("0", { metaKey: true })).kind).toBe("none");
    expect(keyIntent(key("ArrowLeft", { altKey: true })).kind).toBe("none");
  });

  test("any other key asks nothing", () => {
    expect(keyIntent(key("a")).kind).toBe("none");
    expect(keyIntent(key("Enter")).kind).toBe("none");
  });
});
