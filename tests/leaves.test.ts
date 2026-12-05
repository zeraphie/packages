import { expect, test } from "bun:test";

import { leavesBetween } from "../src/index.js";

test("one spread forward turns the leaf between them", () => {
  expect(leavesBetween(0, 1)).toEqual([1]);
});

test("several spreads forward lift the nearest leaf on the right first", () => {
  expect(leavesBetween(0, 3)).toEqual([1, 2, 3]);
});

test("several spreads back lift the nearest leaf on the left first", () => {
  expect(leavesBetween(3, 0)).toEqual([3, 2, 1]);
});

test("staying put turns nothing", () => {
  expect(leavesBetween(2, 2)).toEqual([]);
});
