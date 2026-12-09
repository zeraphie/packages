import { describe, expect, test } from "bun:test";

import type { ChoiceKnob, NumberKnob, ToggleKnob } from "../src/knob.js";
import {
  readValues,
  startingValue,
  storeKey,
  valuesToKeep,
  writeValues,
  type KnobStorage,
} from "../src/store.js";

/** A storage held in a map, as the browser's would hold it. */
function storage(items: Record<string, string> = {}): KnobStorage & { items: Map<string, string> } {
  const held = new Map(Object.entries(items));
  return {
    items: held,
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => void held.set(key, value),
    removeItem: (key) => void held.delete(key),
  };
}

const SHAPE: ChoiceKnob = {
  kind: "choice",
  key: "turnAnimation.shape",
  label: "Shape",
  value: "arc",
  options: [
    { label: "Arc", value: "arc" },
    { label: "Peel", value: "peel" },
  ],
  change: () => {},
};
const TIME: NumberKnob = {
  kind: "number",
  key: "turnAnimation.duration",
  label: "Time",
  value: 760,
  min: 200,
  max: 4000,
  step: 20,
  unit: "ms",
  change: () => {},
};
const ONE_PAGE: ToggleKnob = {
  kind: "toggle",
  key: "onePage",
  label: "One page at a time",
  value: false,
  change: () => {},
};

describe("storeKey", () => {
  test("keeps each package under a key of its own", () => {
    expect(storeKey("z-page-turner")).not.toBe(storeKey("knobs"));
  });
});

describe("readValues", () => {
  test("reads what was kept for the package", () => {
    const kept = storage({ [storeKey("z-page-turner")]: '{"turnAnimation.shape":"peel"}' });
    expect(readValues(kept, "z-page-turner")).toEqual({ "turnAnimation.shape": "peel" });
  });

  test("reads nothing for a package with nothing kept", () => {
    expect(readValues(storage(), "z-page-turner")).toEqual({});
  });

  test("reads nothing from what cannot be read, rather than failing", () => {
    for (const held of ["{not json", "[1,2]", "null", '"peel"']) {
      expect(readValues(storage({ [storeKey("p")]: held }), "p")).toEqual({});
    }
  });

  test("leaves out values no knob could hold", () => {
    const kept = storage({ [storeKey("p")]: '{"a":"x","b":2,"c":true,"d":null,"e":{"f":1}}' });
    expect(readValues(kept, "p")).toEqual({ a: "x", b: 2, c: true });
  });

  test("reads only its own package's values", () => {
    const kept = storage({ [storeKey("other")]: '{"a":1}' });
    expect(readValues(kept, "p")).toEqual({});
  });
});

describe("writeValues", () => {
  test("keeps values that read back the same", () => {
    const kept = storage();
    writeValues(kept, "p", { "turnAnimation.duration": 1200, onePage: true });
    expect(readValues(kept, "p")).toEqual({ "turnAnimation.duration": 1200, onePage: true });
  });

  test("clears the package's key when there is nothing to keep", () => {
    const kept = storage({ [storeKey("p")]: '{"a":1}' });
    writeValues(kept, "p", {});
    expect(kept.items.has(storeKey("p"))).toBe(false);
  });
});

describe("startingValue", () => {
  test("takes a kept value that still fits its knob", () => {
    expect(startingValue(SHAPE, "peel")).toBe("peel");
    expect(startingValue(TIME, 1200)).toBe(1200);
    expect(startingValue(ONE_PAGE, true)).toBe(true);
  });

  test("starts at the knob's first value when nothing is kept", () => {
    expect(startingValue(SHAPE, undefined)).toBe("arc");
    expect(startingValue(TIME, undefined)).toBe(760);
    expect(startingValue(ONE_PAGE, undefined)).toBe(false);
  });

  test("starts at the first value when the kept one is of the wrong kind", () => {
    expect(startingValue(SHAPE, 3)).toBe("arc");
    expect(startingValue(TIME, "1200")).toBe(760);
    expect(startingValue(ONE_PAGE, "true")).toBe(false);
  });

  test("starts at the first value when the kept option is gone", () => {
    expect(startingValue(SHAPE, "curl")).toBe("arc");
  });

  test("brings a kept number into the knob's range and onto its step", () => {
    expect(startingValue(TIME, 9000)).toBe(4000);
    expect(startingValue(TIME, 1234)).toBe(1240);
  });
});

describe("valuesToKeep", () => {
  test("keeps only the values that differ from their knob's first", () => {
    const values = { "turnAnimation.shape": "peel", "turnAnimation.duration": 760, onePage: false };
    expect(valuesToKeep([SHAPE, TIME, ONE_PAGE], values)).toEqual({
      "turnAnimation.shape": "peel",
    });
  });

  test("keeps nothing for a key no knob has", () => {
    expect(valuesToKeep([SHAPE], { gone: 1 })).toEqual({});
  });
});
