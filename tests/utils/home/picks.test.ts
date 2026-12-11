import { describe, expect, test } from "bun:test";

import {
  movedPick,
  pickedLevels,
  startingPicks,
  wheelCount,
  withPick,
} from "../../../src/utils/home/picks.js";
import { COUNTS, docsOnly, full, groupsOf } from "./fixtures.js";

describe("what the home page starts with", () => {
  for (const count of COUNTS) {
    test(`picks the first of ${count} packages, its examples and their first page`, () => {
      expect(startingPicks(groupsOf(count))).toEqual({
        group: 0,
        package: 0,
        section: "examples",
        page: 0,
      });
    });
  }

  test("picks Docs for a first package with no examples", () => {
    expect(startingPicks([{ packages: [docsOnly()] }])).toEqual({
      group: 0,
      package: 0,
      section: "docs",
      page: 0,
    });
  });

  test("picks only the group when it holds no packages", () => {
    expect(startingPicks([{ packages: [] }])).toEqual({ group: 0 });
    expect(startingPicks([])).toEqual({ group: 0 });
  });

  test("picks no section for a package with neither examples nor docs", () => {
    expect(startingPicks([{ packages: [{ sections: [] }] }])).toEqual({ group: 0, package: 0 });
  });
});

describe("picking at a level", () => {
  const groups = [{ packages: [full(), docsOnly(4), full(1, 3)] }, { packages: [full(2, 2)] }];

  test("keeps Docs picked as the package changes, at its first page", () => {
    const docs = withPick(groups, startingPicks(groups), "section", "docs");
    const there = withPick(groups, withPick(groups, docs, "page", 1), "package", 2);
    expect(there).toEqual({ group: 0, package: 2, section: "docs", page: 0 });
  });

  test("falls to Docs for a package with no examples, and stays there after", () => {
    const onDocsOnly = withPick(groups, startingPicks(groups), "package", 1);
    expect(onDocsOnly.section).toBe("docs");
    expect(withPick(groups, onDocsOnly, "package", 2).section).toBe("docs");
  });

  test("starts a new group at its first package", () => {
    const deep = withPick(groups, startingPicks(groups), "package", 2);
    expect(withPick(groups, deep, "group", 1)).toEqual({
      group: 1,
      package: 0,
      section: "examples",
      page: 0,
    });
  });

  test("starts a new section at its first page", () => {
    const later = withPick(groups, startingPicks(groups), "page", 2);
    expect(withPick(groups, later, "section", "docs").page).toBe(0);
  });

  test("refuses an item its level does not hold", () => {
    const start = startingPicks(groups);
    expect(() => withPick(groups, start, "package", 3)).toThrow(RangeError);
    expect(() => withPick(groups, start, "group", 2)).toThrow(RangeError);
    expect(() => withPick(groups, start, "page", 3)).toThrow(RangeError);
    expect(() =>
      withPick(groups, withPick(groups, start, "package", 1), "section", "examples")
    ).toThrow(RangeError);
    expect(() => withPick(groups, start, "section", 1)).toThrow(RangeError);
  });
});

describe("moving a pair's pick", () => {
  test("moves between Examples and Docs, and stops at each", () => {
    const groups = groupsOf(4);
    const docs = movedPick(groups, startingPicks(groups), "section", 1);
    expect(docs.section).toBe("docs");
    expect(movedPick(groups, docs, "section", 1)).toEqual(docs);
    expect(movedPick(groups, docs, "section", -1).section).toBe("examples");
  });

  test("moves between the two groups, and stops at each", () => {
    const groups = groupsOf(4);
    const start = startingPicks(groups);
    expect(movedPick(groups, start, "group", -1)).toEqual(start);
    const internal = movedPick(groups, start, "group", 1);
    expect(internal.group).toBe(1);
    expect(movedPick(groups, internal, "group", 1)).toEqual(internal);
  });

  test("leaves a pair with nothing picked as it is", () => {
    const groups = [{ packages: [] }];
    const picks = startingPicks(groups);
    expect(movedPick(groups, picks, "section", 1)).toEqual(picks);
  });
});

describe("how many items a wheel holds", () => {
  test("is the picked group's packages, and the picked section's pages", () => {
    const groups = [{ packages: [full(3, 2), docsOnly(4)] }, { packages: [full(1, 1)] }];
    const start = startingPicks(groups);
    expect(wheelCount(groups, start, "package")).toBe(2);
    expect(wheelCount(groups, start, "page")).toBe(3);
    expect(wheelCount(groups, withPick(groups, start, "section", "docs"), "page")).toBe(2);
    expect(wheelCount(groups, withPick(groups, start, "group", 1), "package")).toBe(1);
  });

  test("is none where nothing is picked to hold them", () => {
    const groups = [{ packages: [] }];
    expect(wheelCount(groups, startingPicks(groups), "package")).toBe(0);
    expect(wheelCount(groups, startingPicks(groups), "page")).toBe(0);
  });
});

describe("the levels with something picked", () => {
  test("are all four on a full path, and fewer where the repo stops", () => {
    expect(pickedLevels(startingPicks(groupsOf(4)))).toEqual([
      "group",
      "package",
      "section",
      "page",
    ]);
    expect(pickedLevels(startingPicks([{ packages: [] }]))).toEqual(["group"]);
  });
});
