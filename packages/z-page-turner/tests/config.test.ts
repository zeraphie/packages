import { describe, expect, test } from "bun:test";

import { configWith, optionsOf } from "../src/config.js";
import { DEFAULT_OPTIONS } from "../src/options.js";

describe("setting one thing in a config", () => {
  test("sets a plain option, and leaves the rest", () => {
    expect(configWith({ pages: ".page" }, "wheel", true)).toEqual({ pages: ".page", wheel: true });
  });

  test("merges into a group only what is named", () => {
    const config = configWith({ turnAnimation: { shape: "peel" } }, "turnAnimation", {
      duration: 600,
    });
    expect(config).toEqual({ turnAnimation: { shape: "peel", duration: 600 } });
  });

  test("puts one value of a group back to the usual with null, and keeps the others", () => {
    const config = configWith(
      { turnAnimation: { shape: "peel", duration: 600 } },
      "turnAnimation",
      { duration: null }
    );
    expect(config).toEqual({ turnAnimation: { shape: "peel" } });
  });

  test("drops a group once nothing in it is set", () => {
    expect(configWith({ pageWidth: { min: 320 } }, "pageWidth", { min: null })).toEqual({});
  });

  test("puts a whole key back to the usual with null", () => {
    expect(configWith({ wheel: true, pageWidth: { min: 320 } }, "pageWidth", null)).toEqual({
      wheel: true,
    });
    expect(configWith({ wheel: true }, "wheel", null)).toEqual({});
  });

  test("leaves the config it was given as it was", () => {
    const config = { turnAnimation: { shape: "peel" } } as const;
    configWith(config, "turnAnimation", { duration: 600 });
    expect(config).toEqual({ turnAnimation: { shape: "peel" } });
  });
});

describe("the options a config comes to", () => {
  test("are the usual ones when nothing is set", () => {
    expect(optionsOf({})).toEqual(DEFAULT_OPTIONS);
  });

  test("keep the usual values of a group beside the ones set", () => {
    const options = optionsOf({ turnAnimation: { shape: "peel" }, pageWidth: { max: 568 } });
    expect(options.turnAnimation).toEqual({ ...DEFAULT_OPTIONS.turnAnimation, shape: "peel" });
    expect(options.pageWidth).toEqual({ min: 360, max: 568 });
  });

  test("leave out which children are pages and where the book opens", () => {
    expect(optionsOf({ pages: ".page", openAt: 4, wheel: true })).toEqual({
      ...DEFAULT_OPTIONS,
      wheel: true,
    });
  });
});
