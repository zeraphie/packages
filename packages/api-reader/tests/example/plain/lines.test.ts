import { describe, expect, test } from "bun:test";

import { colouredFrom, LinePool } from "../../../example/plain/lines.js";

describe("LinePool", () => {
  test("keeps each distinct line once, across themes and blocks", () => {
    const pool = new LinePool();
    pool.add({ dark: "a\nb\na", light: "c\nb" });
    pool.add({ dark: "b\nd", light: "a" });
    expect(pool.lines).toEqual(["a", "b", "c", "d"]);
  });

  test("gives each block its lines as places in the list", () => {
    const pool = new LinePool();
    pool.add({ dark: "a\nb", light: "c" });
    expect(pool.add({ dark: "c\na\nc", light: "b" })).toEqual({ dark: [2, 0, 2], light: [1] });
  });
});

test("colouredFrom gives a block back as it was added", () => {
  const pool = new LinePool();
  const first = { dark: "one\ntwo\n", light: "one" };
  const second = { dark: "two\nthree", light: "\none" };
  const places = [pool.add(first), pool.add(second)];
  expect(places.map((block) => colouredFrom(pool.lines, block))).toEqual([first, second]);
});
