import { describe, expect, test } from "bun:test";

import { contentsOf, sectionRead } from "../../../src/utils/docs/contents.js";

describe("contentsOf", () => {
  test("indents each section from the shallowest on the page", () => {
    expect(
      contentsOf([
        { id: "a", label: "Static", level: 3 },
        { id: "b", label: "defaults", level: 4 },
        { id: "c", label: "Methods", level: 3 },
      ])
    ).toEqual([
      { id: "a", label: "Static", depth: 0 },
      { id: "b", label: "defaults", depth: 1 },
      { id: "c", label: "Methods", depth: 0 },
    ]);
  });

  test("shows nothing for a page with fewer than two sections", () => {
    expect(contentsOf([])).toEqual([]);
    expect(contentsOf([{ id: "a", label: "Only", level: 2 }])).toEqual([]);
  });
});

describe("sectionRead", () => {
  const TOPS = [
    { id: "a", top: -400 },
    { id: "b", top: 60 },
    { id: "c", top: 500 },
  ];

  test("takes the last section whose top has reached the reading line", () => {
    expect(sectionRead(TOPS, 80)).toBe("b");
    expect(sectionRead(TOPS, 40)).toBe("a");
  });

  test("takes the first section while none has reached the line, and none on an empty page", () => {
    expect(sectionRead([{ id: "a", top: 300 }], 80)).toBe("a");
    expect(sectionRead([], 80)).toBeUndefined();
  });
});
