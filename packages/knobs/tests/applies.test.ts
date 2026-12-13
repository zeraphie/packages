import { describe, expect, test } from "bun:test";

import { appliesNow, heldBy, shownGroups } from "../src/applies.js";
import type { ChoiceKnob, KnobGroup, NumberKnob } from "../src/knob.js";

const kind: ChoiceKnob = {
  kind: "choice",
  key: "kind",
  label: "Kind",
  value: "flat",
  options: [
    { label: "Flat", value: "flat" },
    { label: "Depth", value: "depth" },
  ],
  read: () => "flat",
  change: () => {},
};

const time: NumberKnob = {
  kind: "number",
  key: "time",
  label: "Time",
  value: 600,
  min: 0,
  max: 2000,
  step: 50,
  applies: (values) => values["kind"] === "flat",
  read: () => 600,
  change: () => {},
};

const GROUPS: KnobGroup[] = [
  {
    name: "Camera",
    knobs: [
      kind,
      {
        kind: "action",
        label: "Go to",
        actions: [
          { label: "Fit", run: () => {}, applies: (values) => values["kind"] === "flat" },
          { label: "Home", run: () => {}, applies: (values) => values["kind"] === "depth" },
        ],
      },
      {
        kind: "action",
        label: "Flat only",
        actions: [
          { label: "Centre", run: () => {}, applies: (values) => values["kind"] === "flat" },
        ],
      },
      { kind: "readout", label: "Now", read: () => "" },
    ],
  },
  { name: "Glide", knobs: [time] },
  {
    name: "Depth",
    applies: (values) => values["kind"] === "depth",
    knobs: [{ kind: "readout", label: "Travel", read: () => "" }],
  },
];

describe("whether something has anything to do", () => {
  test("it has when it does not say", () => {
    expect(appliesNow({}, {})).toBe(true);
  });

  test("it says for itself from the values held", () => {
    expect(appliesNow(time, { kind: "flat" })).toBe(true);
    expect(appliesNow(time, { kind: "depth" })).toBe(false);
  });
});

describe("the values every knob holds", () => {
  test("are what is kept for each, or its first value where nothing is", () => {
    expect(heldBy(GROUPS, {})).toEqual({ kind: "flat", time: 600 });
    expect(heldBy(GROUPS, { time: 100 })).toEqual({ kind: "flat", time: 100 });
  });

  test("keep a value that belongs to no knob here", () => {
    expect(heldBy(GROUPS, { other: true })["other"]).toBe(true);
  });
});

describe("what a panel shows now", () => {
  test("shows everything that does not say when it applies", () => {
    const [camera] = shownGroups(GROUPS, {});
    expect(camera?.isShown).toBe(true);
    expect(camera?.knobs[0]).toEqual({ isShown: true, actions: [] });
    expect(camera?.knobs[3]?.isShown).toBe(true);
  });

  test("counts a knob with nothing kept at its first value", () => {
    const [, glide] = shownGroups(GROUPS, {});
    expect(glide?.knobs[0]?.isShown).toBe(true);
  });

  test("shows each button of a row by itself", () => {
    const flat = shownGroups(GROUPS, { kind: "flat" })[0]?.knobs[1];
    expect(flat).toEqual({ isShown: true, actions: [true, false] });
    const depth = shownGroups(GROUPS, { kind: "depth" })[0]?.knobs[1];
    expect(depth).toEqual({ isShown: true, actions: [false, true] });
  });

  test("hides a row of buttons with no button to show", () => {
    const row = shownGroups(GROUPS, { kind: "depth" })[0]?.knobs[2];
    expect(row).toEqual({ isShown: false, actions: [false] });
  });

  test("hides a knob that has nothing to do, and with it a group left with no knob", () => {
    const [, glide] = shownGroups(GROUPS, { kind: "depth" });
    expect(glide?.knobs[0]?.isShown).toBe(false);
    expect(glide?.isShown).toBe(false);
  });

  test("hides a group that says it has nothing to do, whatever its knobs say", () => {
    const flat = shownGroups(GROUPS, { kind: "flat" })[2];
    expect(flat?.isShown).toBe(false);
    expect(flat?.knobs[0]?.isShown).toBe(true);
    expect(shownGroups(GROUPS, { kind: "depth" })[2]?.isShown).toBe(true);
  });

  test("shows a hidden thing again when the values come back", () => {
    const hidden = shownGroups(GROUPS, { kind: "depth" })[1];
    const back = shownGroups(GROUPS, { kind: "flat" })[1];
    expect(hidden?.isShown).toBe(false);
    expect(back?.isShown).toBe(true);
  });

  test("gives a group and a knob for each one it was given, in order", () => {
    const shown = shownGroups(GROUPS, {});
    expect(shown.map((group) => group.knobs.length)).toEqual([4, 1, 1]);
  });
});
