import { describe, expect, test } from "bun:test";

import type { KnobGroup } from "../src/knob.js";
import { HEARD_KEPT, summaryOf, heardWith } from "../src/summary.js";

const ANIMATION: KnobGroup = {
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
      read: () => "arc",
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
      read: () => 760,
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
      read: () => 0.2,
      change: () => {},
    },
  ],
};

const MIXED: KnobGroup = {
  name: "Mixed",
  knobs: [
    { kind: "action", label: "Turn", actions: [{ label: "Next", run: () => {} }] },
    {
      kind: "toggle",
      key: "onePage",
      label: "One page",
      value: false,
      read: () => false,
      change: () => {},
    },
    { kind: "readout", label: "Shown", read: () => "Pages 1 and 2" },
    { kind: "log", label: "Events", target: new EventTarget(), events: ["x"] },
  ],
};

describe("summaryOf", () => {
  test("says nothing while its group is open", () => {
    expect(summaryOf(ANIMATION, true, {}, 0)).toBe("");
  });

  test("shut, lists its values in order: an option's label, a number with its unit and decimals", () => {
    expect(summaryOf(ANIMATION, false, {}, 0)).toBe("Arc, 760 ms, 0.20");
  });

  test("shows the values the knobs hold now, not their first ones", () => {
    const values = { shape: "peel", duration: 1200, fanGap: 0.4 };
    expect(summaryOf(ANIMATION, false, values, 0)).toBe("Peel, 1200 ms, 0.40");
  });

  test("shows a toggle as on or off and a log as its count, and leaves out actions and readouts", () => {
    expect(summaryOf(MIXED, false, {}, 3)).toBe("off, 3");
    expect(summaryOf(MIXED, false, { onePage: true }, 0)).toBe("on, 0");
  });
});

describe("a group's own wording", () => {
  const worded: KnobGroup = {
    ...ANIMATION,
    summary: (values) => `${String(values.shape)}, ${String(values.duration)} ms`,
  };

  test("is what a shut group says, in place of the built wording", () => {
    expect(summaryOf(worded, false, { shape: "peel", duration: 1200 }, 0)).toBe("peel, 1200 ms");
  });

  test("is given its knobs' first values where nothing has been set", () => {
    expect(summaryOf(worded, false, {}, 0)).toBe("arc, 760 ms");
  });

  test("is not shown while the group is open", () => {
    expect(summaryOf(worded, true, {}, 0)).toBe("");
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

describe("a shut group with a knob that has nothing to do", () => {
  const group: KnobGroup = {
    name: "Carry on",
    knobs: [
      {
        kind: "choice",
        key: "slowing",
        label: "Slowing",
        value: "spring",
        options: [
          { label: "Spring", value: "spring" },
          { label: "Friction", value: "friction" },
        ],
        read: () => "spring",
        change: () => {},
      },
      {
        kind: "number",
        key: "smoothMs",
        label: "Spring",
        value: 550,
        min: 100,
        max: 1500,
        step: 50,
        unit: "ms",
        applies: (values) => values["slowing"] === "spring",
        read: () => 550,
        change: () => {},
      },
    ],
  };

  test("says the knob's value while it applies", () => {
    expect(summaryOf(group, false, { slowing: "spring", smoothMs: 550 }, 0)).toBe("Spring, 550 ms");
  });

  test("leaves the knob out while it does not", () => {
    expect(summaryOf(group, false, { slowing: "friction", smoothMs: 550 }, 0)).toBe("Friction");
  });
});
