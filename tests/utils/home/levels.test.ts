import { describe, expect, test } from "bun:test";

import { cellCentre, columnX, type HexCell } from "../../../src/utils/home/lattice.js";
import {
  LEVEL_COLUMNS,
  LEVELS,
  nearestWheel,
  pairCell,
  wheelPlaces,
} from "../../../src/utils/home/levels.js";

import { COUNTS } from "./fixtures.js";

const RADIUS = 64;

function key(cell: HexCell): string {
  return `${cell.column},${cell.row}`;
}

describe("where the levels sit", () => {
  test("go left to right, with two empty columns between each", () => {
    expect(LEVELS.map((level) => LEVEL_COLUMNS[level])).toEqual([1, 4, 7, 10]);
  });

  test("puts each pair half a row above and below a wheel's centre row", () => {
    const centreRow = cellCentre(wheelPlaces("package", 1, 0)[0]!.cell, RADIUS).y;
    for (const level of ["group", "section"] as const) {
      const above = cellCentre(pairCell(level, 0), RADIUS).y;
      const below = cellCentre(pairCell(level, 1), RADIUS).y;
      expect(above - centreRow).toBeCloseTo(-(Math.sqrt(3) * RADIUS) / 2);
      expect(below - centreRow).toBeCloseTo((Math.sqrt(3) * RADIUS) / 2);
    }
  });

  test("puts both wheels' centre rows level with each other", () => {
    const packages = cellCentre(wheelPlaces("package", 3, 1)[1]!.cell, RADIUS).y;
    const pages = cellCentre(wheelPlaces("page", 3, 1)[1]!.cell, RADIUS).y;
    expect(packages).toBe(pages);
  });
});

describe("what a wheel shows", () => {
  for (const count of COUNTS) {
    test(`shows the picked of ${count} on the centre row, whichever is picked`, () => {
      for (let picked = 0; picked < count; picked += 1) {
        const places = wheelPlaces("package", count, picked);
        const centre = places.find((place) => place.index === picked);
        expect(centre?.cell).toEqual({ column: LEVEL_COLUMNS.package, row: 0 });
        expect(centre?.isFaded).toBe(false);
      }
    });

    test(`shows of ${count} no more than two either side, in order, the furthest faded`, () => {
      for (let picked = 0; picked < count; picked += 1) {
        const places = wheelPlaces("package", count, picked);
        const expected = [];
        for (let index = picked - 2; index <= picked + 2; index += 1) {
          if (index >= 0 && index < count) {
            expected.push({ index, row: index - picked, isFaded: Math.abs(index - picked) === 2 });
          }
        }
        expect(
          places.map((place) => ({
            index: place.index,
            row: place.cell.row,
            isFaded: place.isFaded,
          }))
        ).toEqual(expected);
      }
    });

    test(`keeps every hex of the four levels on a cell of its own with ${count} packages`, () => {
      for (let picked = 0; picked < count; picked += 1) {
        const cells = [
          pairCell("group", 0),
          pairCell("group", 1),
          ...wheelPlaces("package", count, picked).map((place) => place.cell),
          pairCell("section", 0),
          pairCell("section", 1),
          ...wheelPlaces("page", 3, 1).map((place) => place.cell),
        ];
        expect(new Set(cells.map(key)).size).toBe(cells.length);
      }
    });
  }

  test("shows five of 12 from the middle, and three from either end", () => {
    expect(wheelPlaces("package", 12, 5).map((place) => place.index)).toEqual([3, 4, 5, 6, 7]);
    expect(wheelPlaces("package", 12, 0).map((place) => place.index)).toEqual([0, 1, 2]);
    expect(wheelPlaces("package", 12, 11).map((place) => place.index)).toEqual([9, 10, 11]);
  });

  test("puts a wheel's items in its own level's column", () => {
    expect(wheelPlaces("page", 4, 2).every((place) => place.cell.column === 10)).toBe(true);
  });

  test("shows nothing for a wheel that holds nothing", () => {
    expect(wheelPlaces("page", 0, 0)).toEqual([]);
  });

  test("refuses a pick the wheel does not hold", () => {
    expect(() => wheelPlaces("package", 4, 4)).toThrow(RangeError);
    expect(() => wheelPlaces("package", 4, -1)).toThrow(RangeError);
    expect(() => wheelPlaces("package", 4, 1.5)).toThrow(RangeError);
  });
});

describe("the wheel nearest a pointer", () => {
  const packages = columnX(LEVEL_COLUMNS.package, RADIUS);
  const pages = columnX(LEVEL_COLUMNS.page, RADIUS);

  test("is the package wheel left of halfway between the two, and the page wheel right of it", () => {
    const halfway = (packages + pages) / 2;
    expect(nearestWheel(halfway - 1, RADIUS)).toBe("package");
    expect(nearestWheel(halfway + 1, RADIUS)).toBe("page");
  });

  test("is the package wheel when the pointer is as near to both", () => {
    expect(nearestWheel((packages + pages) / 2, RADIUS)).toBe("package");
  });

  test("is the nearer wheel however far out the pointer is", () => {
    expect(nearestWheel(-5000, RADIUS)).toBe("package");
    expect(nearestWheel(5000, RADIUS)).toBe("page");
  });

  test("follows the radius", () => {
    expect(nearestWheel(600, 64)).toBe("package");
    expect(nearestWheel(600, 32)).toBe("page");
  });
});
