import { expect, test } from "bun:test";

import { strengthOf } from "../../../example/shared/strength.js";

test("each character adds the bits its keyspace holds", () => {
  expect(strengthOf(8, 2)).toBe(8);
  expect(strengthOf(16, 16)).toBe(64);
});

test("rounds down to whole bits", () => {
  // 16 characters from 80 is 101.16 bits.
  expect(strengthOf(16, 80)).toBe(101);
});

test("a keyspace of one character has no strength", () => {
  expect(strengthOf(20, 1)).toBe(0);
});
