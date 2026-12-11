import { expect, test } from "bun:test";

import { RANDOM_LIMIT, randomInteger, type RandomBytes } from "../src/random.js";

/** Random bytes that come in the order given, one per draw. */
function bytes(...values: number[]): RandomBytes {
  const queue = [...values];
  return (into) => {
    into[0] = queue.shift() ?? 0;
    return into;
  };
}

test("a byte falls into the range by its remainder", () => {
  expect(randomInteger(0, 9, bytes(7))).toBe(7);
  expect(randomInteger(0, 9, bytes(13))).toBe(3);
  expect(randomInteger(5, 6, bytes(3))).toBe(6);
});

test("a byte past the last fair one is thrown away and another drawn", () => {
  // Ten numbers: bytes 250 to 255 would favour 0 to 5.
  expect(randomInteger(0, 9, bytes(250, 255, 4))).toBe(4);
  expect(randomInteger(0, 9, bytes(249))).toBe(9);
});

test("a range of one always gives its number", () => {
  expect(randomInteger(3, 3, bytes(200))).toBe(3);
});

test("every number of a range comes up, from the browser's crypto", () => {
  const seen = new Set<number>();
  for (let draw = 0; draw < 2000; draw++) {
    seen.add(randomInteger(0, 9));
  }
  expect([...seen].toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("a range a byte cannot cover is refused", () => {
  expect(() => randomInteger(0, RANDOM_LIMIT)).toThrow(RangeError);
  expect(randomInteger(0, RANDOM_LIMIT - 1, bytes(255))).toBe(255);
});

test("an empty or broken range is refused", () => {
  expect(() => randomInteger(5, 4)).toThrow(RangeError);
  expect(() => randomInteger(0.5, 4)).toThrow(RangeError);
});
