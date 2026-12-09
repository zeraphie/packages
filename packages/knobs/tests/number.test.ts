import { describe, expect, test } from "bun:test";

import { decimalsOf, fillOf, numberText, readNumber, withinRange } from "../src/number.js";

const TIME = { min: 200, max: 4000, step: 20 };
const FAN = { min: 0, max: 0.6, step: 0.02 };

describe("decimalsOf", () => {
  test("counts a step's decimals", () => {
    expect(decimalsOf(20)).toBe(0);
    expect(decimalsOf(0.02)).toBe(2);
    expect(decimalsOf(0.5)).toBe(1);
  });
});

describe("withinRange", () => {
  test("keeps a value in range and on its step", () => {
    expect(withinRange(760, TIME)).toBe(760);
  });

  test("brings a value up to the least and down to the most", () => {
    expect(withinRange(-5, TIME)).toBe(200);
    expect(withinRange(9000, TIME)).toBe(4000);
  });

  test("moves a value onto the nearest step, counted from the least", () => {
    expect(withinRange(769, TIME)).toBe(760);
    expect(withinRange(771, TIME)).toBe(780);
    expect(withinRange(5, { min: 1, max: 10, step: 2 })).toBe(5);
  });

  test("gives a decimal step a clean number, without float dust", () => {
    expect(withinRange(0.3, FAN)).toBe(0.3);
    expect(withinRange(0.07, FAN)).toBe(0.08);
  });

  test("never steps past the most when the range is not a whole number of steps", () => {
    expect(withinRange(10, { min: 0, max: 10, step: 3 })).toBe(9);
  });
});

describe("readNumber", () => {
  test("reads a typed number", () => {
    expect(readNumber("1200", TIME)).toBe(1200);
  });

  test("reads past spaces and a unit typed after it", () => {
    expect(readNumber("  900 ms ", TIME)).toBe(900);
  });

  test("reads a decimal comma as a point", () => {
    expect(readNumber("0,4", FAN)).toBe(0.4);
  });

  test("brings what is typed into range and onto the step", () => {
    expect(readNumber("50", TIME)).toBe(200);
    expect(readNumber("1", FAN)).toBe(0.6);
    expect(readNumber("1234", TIME)).toBe(1240);
  });

  test("gives null for a field with no number, so it goes back to its value", () => {
    expect(readNumber("", TIME)).toBeNull();
    expect(readNumber("fast", TIME)).toBeNull();
    expect(readNumber("Infinity", TIME)).toBeNull();
  });
});

describe("numberText", () => {
  test("shows as many decimals as the step has", () => {
    expect(numberText(0.2, 0.02)).toBe("0.20");
    expect(numberText(760, 20)).toBe("760");
  });
});

describe("fillOf", () => {
  test("gives the share of the range a value covers, in percent", () => {
    expect(fillOf(200, TIME)).toBe(0);
    expect(fillOf(4000, TIME)).toBe(100);
    expect(fillOf(0.3, FAN)).toBeCloseTo(50);
  });

  test("keeps the fill within 0 and 100", () => {
    expect(fillOf(-1, FAN)).toBe(0);
    expect(fillOf(2, FAN)).toBe(100);
  });
});
