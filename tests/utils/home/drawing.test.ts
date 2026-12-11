import { describe, expect, test } from "bun:test";

import { hexKey, homeDrawing, placeOf } from "../../../src/utils/home/drawing.js";
import { pairCell } from "../../../src/utils/home/levels.js";
import { startingPicks, withPick } from "../../../src/utils/home/picks.js";
import { COUNTS, docsOnly, groupsOf } from "./fixtures.js";

describe("what the home page draws", () => {
  for (const count of COUNTS) {
    test(`shows one picked hex at each level, whichever of ${count} packages is picked`, () => {
      const groups = groupsOf(count);
      for (let at = 0; at < count; at += 1) {
        const picks = withPick(groups, startingPicks(groups), "package", at);
        const { hexes } = homeDrawing(groups, picks);
        const picked = hexes.filter((hex) => hex.isPicked).map((hex) => hex.key);
        expect(picked).toEqual([
          hexKey(0),
          hexKey(0, at),
          hexKey(0, at, "examples"),
          hexKey(0, at, "examples", 0),
        ]);
      }
    });

    test(`puts every hex on a cell of its own with ${count} packages`, () => {
      const groups = groupsOf(count);
      for (let at = 0; at < count; at += 1) {
        const { hexes } = homeDrawing(
          groups,
          withPick(groups, startingPicks(groups), "package", at)
        );
        const cells = hexes.map((hex) => `${hex.cell.column},${hex.cell.row}`);
        expect(new Set(cells).size).toBe(cells.length);
        expect(new Set(hexes.map((hex) => hex.key)).size).toBe(hexes.length);
      }
    });

    test(`tethers each level to the next, one picked tether per level, with ${count} packages`, () => {
      const groups = groupsOf(count);
      const { hexes, tethers } = homeDrawing(groups, startingPicks(groups));
      expect(tethers.filter((tether) => tether.isPicked)).toHaveLength(3);
      const shown = hexes.filter((hex) => hex.level !== "group" && hex.opacity === 1);
      expect(tethers).toHaveLength(shown.length);
      expect(tethers.map((tether) => tether.key)).toEqual(shown.map((hex) => hex.key));
      expect(tethers.map((tether) => tether.level)).toEqual(shown.map((hex) => hex.level));
      for (const tether of tethers) {
        expect(tether.to.column - tether.from.column).toBe(3);
      }
    });
  }

  test("shows both groups, the picked one's packages only", () => {
    const groups = groupsOf(4);
    const internal = homeDrawing(groups, withPick(groups, startingPicks(groups), "group", 1));
    const packages = internal.hexes.filter((hex) => hex.level === "package");
    expect(packages.map((hex) => hex.key)).toEqual([hexKey(1, 0), hexKey(1, 1), hexKey(1, 2)]);
    expect(internal.hexes.filter((hex) => hex.level === "group")).toHaveLength(2);
  });

  test("leaves a faded hex untethered", () => {
    const groups = groupsOf(12);
    const { hexes, tethers } = homeDrawing(
      groups,
      withPick(groups, startingPicks(groups), "package", 5)
    );
    const faded = hexes.filter((hex) => hex.opacity < 1);
    expect(faded.map((hex) => hex.key)).toEqual([hexKey(0, 3), hexKey(0, 7)]);
    for (const hex of faded) {
      expect(tethers.some((tether) => tether.to === hex.cell)).toBe(false);
    }
  });

  test("wraps a wheel: the last package shows above the first", () => {
    const groups = groupsOf(12);
    const { hexes } = homeDrawing(groups, startingPicks(groups));
    const last = hexes.find((hex) => hex.key === hexKey(0, 11));
    expect(last?.cell).toEqual({ column: 4, row: -1 });
  });

  test("moves a wheel's hexes between rows at a turn between two items, their tethers with them", () => {
    const groups = groupsOf(12);
    const { hexes, tethers } = homeDrawing(groups, startingPicks(groups), {
      package: 0.5,
      page: 0,
    });
    const first = hexes.find((hex) => hex.key === hexKey(0, 0));
    expect(first?.cell.row).toBeCloseTo(-0.5);
    expect(tethers.some((tether) => tether.to === first?.cell)).toBe(true);
    const fading = hexes.find((hex) => hex.key === hexKey(0, 2));
    const tether = tethers.find((each) => each.to === fading?.cell);
    expect(fading?.cell.row).toBeCloseTo(1.5);
    expect(tether?.opacity).toBeCloseTo(0.5);
  });

  test("keeps Docs in the lower place for a package with no examples", () => {
    const groups = [{ packages: [docsOnly(2)] }];
    const { hexes } = homeDrawing(groups, startingPicks(groups));
    const sections = hexes.filter((hex) => hex.level === "section");
    expect(sections.map((hex) => hex.cell)).toEqual([pairCell("section", 1)]);
  });

  test("shows only the group where it holds no packages", () => {
    const groups = [{ packages: [] }];
    expect(homeDrawing(groups, startingPicks(groups))).toEqual({
      hexes: [{ level: "group", key: "0", cell: pairCell("group", 0), isPicked: true, opacity: 1 }],
      tethers: [],
    });
  });
});

describe("where a cell is from the page's middle", () => {
  test("puts the group and page levels as far either side of the middle", () => {
    const left = placeOf({ column: 1, row: 0 }, 64);
    const right = placeOf({ column: 10, row: 0 }, 64);
    expect(left.x).toBe(-right.x);
  });

  test("puts a wheel's centre row on the middle", () => {
    expect(placeOf({ column: 4, row: 0 }, 64).y).toBe(0);
  });
});
