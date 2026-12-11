import { expect, test } from "bun:test";

import { CHARACTER_SETS, isSetLetter, keyspaceOf } from "../src/sets.js";

test("the default sets make lowercase, uppercase, numbers and special characters", () => {
  expect(keyspaceOf("luns")).toBe(
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890!@#$%&*?,./|[]{}()"
  );
});

test("sets join in the order named", () => {
  expect(keyspaceOf("nw")).toBe("1234567890 ");
  expect(keyspaceOf("wn")).toBe(" 1234567890");
});

test("a set named twice is taken once", () => {
  expect(keyspaceOf("nnn")).toBe(CHARACTER_SETS.n);
});

test("a letter that names no set is refused, not written into the keyspace", () => {
  expect(() => keyspaceOf("lx")).toThrow(RangeError);
});

test("no sets at all is refused", () => {
  expect(() => keyspaceOf("")).toThrow(RangeError);
});

test("only the five letters name sets", () => {
  expect(["l", "u", "n", "s", "w"].every(isSetLetter)).toBe(true);
  expect(isSetLetter("x")).toBe(false);
  expect(isSetLetter("toString")).toBe(false);
});
