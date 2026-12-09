import { describe, expect, test } from "bun:test";

import { exampleLinks } from "../../src/utils/example-links.js";

const TURNER = { folder: "z-page-turner", examples: ["plain", "lit", "react"] };

describe("exampleLinks", () => {
  test("lists every example in the package's order, each with its page's path", () => {
    expect(exampleLinks(TURNER).map(({ label, path }) => [label, path])).toEqual([
      ["plain", "/z-page-turner/plain/"],
      ["lit", "/z-page-turner/lit/"],
      ["react", "/z-page-turner/react/"],
    ]);
  });

  test("marks only the example a page shows as current", () => {
    expect(exampleLinks(TURNER, "lit").map((link) => link.isCurrent)).toEqual([false, true, false]);
  });

  test("marks none current where no example is shown", () => {
    expect(exampleLinks(TURNER).some((link) => link.isCurrent)).toBe(false);
  });

  test("marks none current for an example the package does not have", () => {
    expect(exampleLinks(TURNER, "vue").some((link) => link.isCurrent)).toBe(false);
  });

  test("lists nothing for a package with no examples", () => {
    expect(exampleLinks({ folder: "empty", examples: [] })).toEqual([]);
  });
});
