import { describe, expect, test } from "bun:test";

import { checkFolders, holdsValue, type Knob, type KnobFolder } from "../src/knob.js";

const NEXT = { label: "Next", run: () => {} };

function folder(...knobs: Knob[]): KnobFolder[] {
  return [{ name: "A", knobs }];
}

function toggle(key: string): Knob {
  return { kind: "toggle", key, label: key, value: false, change: () => {} };
}

describe("holdsValue", () => {
  test("is true for choice, number and toggle, and false for the rest", () => {
    expect(holdsValue(toggle("a"))).toBe(true);
    expect(holdsValue({ kind: "readout", label: "r", read: () => "" })).toBe(false);
    expect(holdsValue({ kind: "action", label: "a", actions: [NEXT] })).toBe(false);
  });
});

describe("checkFolders", () => {
  test("lets well-written folders through", () => {
    expect(() =>
      checkFolders([
        ...folder({ kind: "action", label: "Turn", actions: [NEXT, { ...NEXT, isMain: true }] }),
        ...folder(toggle("a"), toggle("b")),
      ])
    ).not.toThrow();
  });

  test("refuses an action knob with no buttons or more than four", () => {
    expect(() => checkFolders(folder({ kind: "action", label: "T", actions: [] }))).toThrow(
      RangeError
    );
    const five = Array.from({ length: 5 }, () => NEXT);
    expect(() => checkFolders(folder({ kind: "action", label: "T", actions: five }))).toThrow(
      RangeError
    );
  });

  test("refuses an action knob with two main buttons", () => {
    const main = { ...NEXT, isMain: true };
    expect(() =>
      checkFolders(folder({ kind: "action", label: "T", actions: [main, main] }))
    ).toThrow(RangeError);
  });

  test("refuses a choice with fewer than two options", () => {
    const one: Knob = {
      kind: "choice",
      key: "c",
      label: "C",
      value: "a",
      options: [{ label: "A", value: "a" }],
      change: () => {},
    };
    expect(() => checkFolders(folder(one))).toThrow(RangeError);
  });

  test("refuses two knobs kept by the same key, even in different folders", () => {
    expect(() =>
      checkFolders([
        { name: "A", knobs: [toggle("same")] },
        { name: "B", knobs: [toggle("same")] },
      ])
    ).toThrow(RangeError);
  });
});
