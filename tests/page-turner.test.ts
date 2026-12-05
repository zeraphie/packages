import { describe, expect, test } from "bun:test";

import { PageTurner, type PageTurnerTurnTo } from "../src/index.js";
import { DEFAULT_OPTIONS } from "../src/options.js";

test("a page turner holds the usual options, with no page turner made", () => {
  expect(PageTurner.defaults).toBe(DEFAULT_OPTIONS);
});

describe("a page turner with no book attached", () => {
  test.each([
    ["its spread", (turner: PageTurner) => turner.spread],
    ["its spreads", (turner: PageTurner) => turner.spreads],
    ["its pages per view", (turner: PageTurner) => turner.pagesPerView],
    ["its view", (turner: PageTurner) => turner.view],
    ["a turn on", (turner: PageTurner) => turner.turn("next")],
    ["a turn to a spread", (turner: PageTurner) => turner.turn(3)],
  ])("refuses %s until a book is attached", (_name, ask) => {
    expect(() => ask(new PageTurner())).toThrow();
  });

  test("takes its config set and unset", () => {
    const turner = new PageTurner({ pages: ".page", shape: "peel" });
    turner.set("pages", ".page");
    turner.set("duration", 600);
    turner.unset("duration");
    turner.unset("pages");
  });

  test("lets go of nothing, and leaves a key alone", () => {
    const turner = new PageTurner();
    turner.detach();
    turner.turnOnKeydown({ key: "ArrowRight" } as KeyboardEvent);
  });
});

test("a page turner refuses a turn to nowhere it knows, and says where it can turn", () => {
  expect(() => new PageTurner().turn("middle" as PageTurnerTurnTo)).toThrow(
    'The page turner cannot turn to "middle". ' +
      "It turns to: next, previous, first, last, or a spread by its number."
  );
});
