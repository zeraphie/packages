import { describe, expect, test } from "bun:test";

import { cellCentre, columnX, type HexCell } from "../../../src/utils/home/lattice.js";
import {
  LEVEL_COLUMNS,
  LEVELS,
  nearestWheel,
  pairCell,
  wheelPlaces,
} from "../../../src/utils/home/levels.js";

import { WHEEL_COUNTS } from "./fixtures.js";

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
  for (const count of WHEEL_COUNTS) {
    test(`shows the picked of ${count} whole on the centre row, whichever is picked`, () => {
      for (let picked = 0; picked < count; picked += 1) {
        const centre = wheelPlaces("package", count, picked).find(
          (place) => place.index === picked
        );
        expect(centre?.cell).toEqual({ column: LEVEL_COLUMNS.package, row: 0 });
        expect(centre?.opacity).toBe(1);
      }
    });

    test(`shows each of ${count} once at most, on a row of its own, at any turn`, () => {
      for (let turn = -2 * count; turn <= 2 * count; turn += 0.25) {
        const places = wheelPlaces("package", count, turn);
        expect(places.length).toBeLessThanOrEqual(Math.min(count, 6));
        expect(new Set(places.map((place) => place.index)).size).toBe(places.length);
        expect(new Set(places.map((place) => place.cell.row)).size).toBe(places.length);
      }
    });

    test(`shows no more of ${count} than two rows either side of the centre row at rest`, () => {
      for (let picked = 0; picked < count; picked += 1) {
        const places = wheelPlaces("package", count, picked);
        expect(places).toHaveLength(Math.min(count, 5));
        for (const place of places) {
          expect(Math.abs(place.cell.row)).toBeLessThanOrEqual(2);
        }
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

  test("shows five of 12: the picked, a neighbour either side, and one more faded beyond each", () => {
    const places = wheelPlaces("package", 12, 5);
    expect(places.map((place) => place.index)).toEqual([3, 4, 5, 6, 7]);
    expect(places.map((place) => place.cell.row)).toEqual([-2, -1, 0, 1, 2]);
    expect(places.map((place) => place.opacity)).toEqual([
      expect.closeTo(0.35),
      1,
      1,
      1,
      expect.closeTo(0.35),
    ]);
  });

  test("tethers the picked item and its neighbours, not the faded ones", () => {
    const places = wheelPlaces("package", 12, 5);
    expect(places.map((place) => place.tetherOpacity)).toEqual([0, 1, 1, 1, 0]);
  });

  test("wraps: the last of 12 sit above the first, and the first below the last", () => {
    const byRow = (turn: number): number[] =>
      [...wheelPlaces("package", 12, turn)]
        .sort((a, b) => a.cell.row - b.cell.row)
        .map((place) => place.index);
    expect(byRow(0)).toEqual([10, 11, 0, 1, 2]);
    expect(byRow(11)).toEqual([9, 10, 11, 0, 1]);
  });

  test("shows a wheel of one its one item, and of two the other below", () => {
    expect(wheelPlaces("package", 1, 0).map((place) => place.cell.row)).toEqual([0]);
    expect(wheelPlaces("package", 2, 0).map((place) => place.cell.row)).toEqual([0, 1]);
    expect(wheelPlaces("package", 2, 1).map((place) => place.cell.row)).toEqual([1, 0]);
  });

  test("shows a wheel of three a neighbour either side, and of four one more faded below", () => {
    expect(wheelPlaces("package", 3, 0).map((place) => place.cell.row)).toEqual([0, 1, -1]);
    const four = wheelPlaces("package", 4, 0);
    expect(four.map((place) => place.cell.row)).toEqual([0, 1, 2, -1]);
    expect(four[2]?.opacity).toBeCloseTo(0.35);
  });

  test("puts the items between rows while the wheel is between two of them", () => {
    const places = wheelPlaces("package", 12, 0.5);
    expect(places.find((place) => place.index === 0)?.cell.row).toBeCloseTo(-0.5);
    expect(places.find((place) => place.index === 1)?.cell.row).toBeCloseTo(0.5);
  });

  test("puts a wheel's items in its own level's column", () => {
    expect(wheelPlaces("page", 4, 2).every((place) => place.cell.column === 10)).toBe(true);
  });

  test("shows nothing for a wheel that holds nothing", () => {
    expect(wheelPlaces("page", 0, 0)).toEqual([]);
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
