import { expect, test } from "bun:test";

import { excerpt } from "../src/excerpt.js";

test("keeps text that fits whole", () => {
  expect(excerpt("A short line.", 140)).toBe("A short line.");
  expect(excerpt("exactly ten", 11)).toBe("exactly ten");
});

test("cuts at the last space before the length", () => {
  expect(excerpt("one two three four", 10)).toBe("one two");
});

test("takes a stop off the end of what is cut", () => {
  expect(excerpt("Hello, world and more", 8)).toBe("Hello");
  expect(excerpt("Wait! There is more here", 8)).toBe("Wait");
});

test("cuts text with no space at the length", () => {
  expect(excerpt("abcdefghijkl", 5)).toBe("abcde");
});

test("cuts to nothing where the only space is past the length, as 2.0 did", () => {
  expect(excerpt("abcdefghijkl mn", 5)).toBe("");
});

test("cuts to 140 characters by default", () => {
  const long = Array.from({ length: 40 }, () => "word").join(" ");
  const short = excerpt(long);
  expect(short.length).toBeLessThanOrEqual(140);
  expect(long.startsWith(short)).toBe(true);
});
