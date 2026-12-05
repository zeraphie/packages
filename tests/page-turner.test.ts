import { describe, expect, test } from "bun:test";

import { PageTurner, type TurnTo } from "../src/index.js";
import { DEFAULT_OPTIONS } from "../src/options.js";

test("a page turner holds the usual options, with no page turner made", () => {
  expect(PageTurner.defaults).toBe(DEFAULT_OPTIONS);
});

describe("a page turner with no book attached", () => {
  test("starts on the first spread of one", () => {
    const turner = new PageTurner({ pages: ".page", shape: "peel" });
    expect(turner.spread).toBe(0);
    expect(turner.spreads).toBe(1);
    expect(turner.perView).toBe(2);
  });

  test("takes every turn and stays put", () => {
    const turner = new PageTurner();
    turner.turn("next");
    turner.turn("next", 2);
    turner.turn("previous");
    turner.turn("first");
    turner.turn("last");
    turner.turn(3);
    expect(turner.spread).toBe(0);
  });

  test("takes its config set and unset", () => {
    const turner = new PageTurner();
    turner.set("pages", ".page");
    turner.set("duration", 600);
    turner.unset("duration");
    turner.unset("pages");
    turner.detach();
  });
});

test("a page turner refuses a turn to nowhere it knows, and says where it can turn", () => {
  expect(() => new PageTurner().turn("middle" as TurnTo)).toThrow(
    'The page turner cannot turn to "middle". ' +
      "It turns to: next, previous, first, last, or a spread by its number."
  );
});
