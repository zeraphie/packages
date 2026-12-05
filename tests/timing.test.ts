import { expect, test } from "bun:test";

import { EASES, easeInOutCubic, easeOutCubic, turnDuration } from "../src/timing.js";

test("a turn from partway takes its share of a whole turn", () => {
  expect(turnDuration(1, 760)).toBe(760);
  expect(turnDuration(0.5, 760)).toBe(380);
});

test("a turn from a hair away still takes the least", () => {
  expect(turnDuration(0.01, 760)).toBe(130);
});

test("eases out cubically", () => {
  expect(easeOutCubic(0)).toBe(0);
  expect(easeOutCubic(0.5)).toBe(0.875);
  expect(easeOutCubic(1)).toBe(1);
});

test("eases in and out cubically, level at the middle", () => {
  expect(easeInOutCubic(0)).toBe(0);
  expect(easeInOutCubic(0.25)).toBe(0.0625);
  expect(easeInOutCubic(0.5)).toBe(0.5);
  expect(easeInOutCubic(0.75)).toBe(0.9375);
  expect(easeInOutCubic(1)).toBe(1);
});

test("names an ease for each option", () => {
  expect(EASES["in-out"]).toBe(easeInOutCubic);
  expect(EASES.out).toBe(easeOutCubic);
});
