import { describe, expect, test } from "bun:test";

import type { KnobFolder } from "../src/knob.js";
import { HEARD_KEPT, asideOf, heardWith } from "../src/summary.js";

const ANIMATION: KnobFolder = {
  name: "Animation",
  knobs: [
    {
      kind: "choice",
      key: "shape",
      label: "Shape",
      value: "arc",
      options: [
        { label: "Arc", value: "arc" },
        { label: "Peel", value: "peel" },
      ],
      change: () => {},
    },
    {
      kind: "number",
      key: "duration",
      label: "Time",
      value: 760,
      min: 200,
      max: 4000,
      step: 20,
      unit: "ms",
      change: () => {},
    },
    {
      kind: "number",
      key: "fanGap",
      label: "Fan",
      value: 0.2,
      min: 0,
      max: 0.6,
      step: 0.02,
      change: () => {},
    },
  ],
};

const MIXED: KnobFolder = {
  name: "Mixed",
  knobs: [
    { kind: "action", label: "Turn", actions: [{ label: "Next", run: () => {} }] },
    { kind: "toggle", key: "onePage", label: "One page", value: false, change: () => {} },
    { kind: "readout", label: "Shown", read: () => "Pages 1 and 2" },
    { kind: "log", label: "Heard", target: new EventTarget(), events: ["x"] },
  ],
};

describe("asideOf", () => {
  test("says nothing while its folder is open", () => {
    expect(asideOf(ANIMATION, true, {}, 0)).toBe("");
  });

  test("shut, lists its values in order: an option's label, a number with its unit and decimals", () => {
    expect(asideOf(ANIMATION, false, {}, 0)).toBe("Arc, 760 ms, 0.20");
  });

  test("shows the values the knobs hold now, not their first ones", () => {
    const values = { shape: "peel", duration: 1200, fanGap: 0.4 };
    expect(asideOf(ANIMATION, false, values, 0)).toBe("Peel, 1200 ms, 0.40");
  });

  test("shows a toggle as on or off and a log as its count, and leaves out actions and readouts", () => {
    expect(asideOf(MIXED, false, {}, 3)).toBe("off, 3");
    expect(asideOf(MIXED, false, { onePage: true }, 0)).toBe("on, 0");
  });
});

describe("heardWith", () => {
  test("puts the newest line first", () => {
    expect(heardWith(["older"], "newer")).toEqual(["newer", "older"]);
  });

  test("keeps no more lines than the log keeps, dropping the oldest", () => {
    const full = ["5", "4", "3", "2", "1"];
    const heard = heardWith(full, "6");
    expect(heard).toHaveLength(HEARD_KEPT);
    expect(heard[0]).toBe("6");
    expect(heard).not.toContain("1");
  });
});
