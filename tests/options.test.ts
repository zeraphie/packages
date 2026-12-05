import { expect, test } from "bun:test";

import { DEFAULT_OPTIONS } from "../src/options.js";

test("the starting options are the ones judged in the example, and the journal's page widths", () => {
  expect(DEFAULT_OPTIONS).toEqual({
    shape: "arc",
    duration: 760,
    ease: "in-out",
    bend: 0.9,
    twist: 0.24,
    turnOverPast: 0.5,
    cornerTint: 0.35,
    shade: 0.45,
    shadow: 0.4,
    fanGap: 0.2,
    wheel: false,
    leastPageWidth: 360,
    mostPageWidth: 500,
  });
});
