import { describe, expect, test } from "bun:test";

import { checkGroups, holdsValue, knobNameSlot, type Knob, type KnobGroup } from "../src/knob.js";

const NEXT = { label: "Next", run: () => {} };

function group(...knobs: Knob[]): KnobGroup[] {
  return [{ name: "A", knobs }];
}

function toggle(key: string): Knob {
  return { kind: "toggle", key, label: key, value: false, read: () => false, change: () => {} };
}

describe("knobNameSlot", () => {
  test("names a slot by the knob's key, apart from every other key's", () => {
    expect(knobNameSlot("turnAnimation.duration")).toBe("name:turnAnimation.duration");
    expect(knobNameSlot("a")).not.toBe(knobNameSlot("b"));
  });
});

describe("holdsValue", () => {
  test("is true for choice, number and toggle, and false for the rest", () => {
    expect(holdsValue(toggle("a"))).toBe(true);
    expect(holdsValue({ kind: "readout", label: "r", read: () => "" })).toBe(false);
    expect(holdsValue({ kind: "action", label: "a", actions: [NEXT] })).toBe(false);
  });
});

describe("checkGroups", () => {
  test("lets well-written groups through", () => {
    expect(() =>
      checkGroups([
        ...group({ kind: "action", label: "Turn", actions: [NEXT, { ...NEXT, isMain: true }] }),
        ...group(toggle("a"), toggle("b")),
      ])
    ).not.toThrow();
  });

  test("refuses an action knob with no buttons or more than four", () => {
    expect(() => checkGroups(group({ kind: "action", label: "T", actions: [] }))).toThrow(
      RangeError
    );
    const five = Array.from({ length: 5 }, () => NEXT);
    expect(() => checkGroups(group({ kind: "action", label: "T", actions: five }))).toThrow(
      RangeError
    );
  });

  test("refuses an action knob with two main buttons", () => {
    const main = { ...NEXT, isMain: true };
    expect(() => checkGroups(group({ kind: "action", label: "T", actions: [main, main] }))).toThrow(
      RangeError
    );
  });

  test("refuses a choice with fewer than two options", () => {
    const one: Knob = {
      kind: "choice",
      key: "c",
      label: "C",
      value: "a",
      options: [{ label: "A", value: "a" }],
      read: () => "a",
      change: () => {},
    };
    expect(() => checkGroups(group(one))).toThrow(RangeError);
  });

  test("refuses two knobs kept by the same key, even in different groups", () => {
    expect(() =>
      checkGroups([
        { name: "A", knobs: [toggle("same")] },
        { name: "B", knobs: [toggle("same")] },
      ])
    ).toThrow(RangeError);
  });
});
