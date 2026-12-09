import { describe, expect, test } from "bun:test";

import { storedScroll } from "../../../src/utils/router/scroll.js";

describe("storedScroll", () => {
  test("reads the position the router keeps in the entry", () => {
    expect(storedScroll({ index: 3, scrollX: 0, scrollY: 840 })).toEqual({ left: 0, top: 840 });
  });

  test("finds none in an entry with no state or no position", () => {
    expect([storedScroll(null), storedScroll({ index: 3 }), storedScroll("x")]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});
