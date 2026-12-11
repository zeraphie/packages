import { describe, expect, test } from "bun:test";

import { keptSection } from "../../../src/utils/home/sections.js";

describe("the section kept as the package changes", () => {
  test("keeps Examples or Docs when the new package has it", () => {
    expect(keptSection("examples", ["examples", "docs"])).toBe("examples");
    expect(keptSection("docs", ["examples", "docs"])).toBe("docs");
  });

  test("falls to Docs for a package with no examples", () => {
    expect(keptSection("examples", ["docs"])).toBe("docs");
  });

  test("falls to Examples for a package with no docs", () => {
    expect(keptSection("docs", ["examples"])).toBe("examples");
  });

  test("picks nothing when nothing was picked", () => {
    expect(keptSection(undefined, ["examples", "docs"])).toBeUndefined();
  });

  test("picks nothing for a package with neither", () => {
    expect(keptSection("examples", [])).toBeUndefined();
  });
});
