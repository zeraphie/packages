import { describe, expect, test } from "bun:test";

import {
  ANCHOR,
  CLUSTER_PLACES,
  examplePlaces,
  examplesCluster,
  packageCells,
  toPage,
  type AxialCell,
} from "../../src/utils/bench-lattice.js";

/** How many steps apart two cells are on the lattice. */
function stepsBetween(a: AxialCell, b: AxialCell): number {
  const q = a.q - b.q;
  const r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

const keyOf = ({ q, r }: AxialCell): string => `${q},${r}`;

/** The cells a cluster fills: its centre and its examples' places. */
function filledBy(centre: AxialCell, places: readonly number[]): AxialCell[] {
  return [0, ...places].map((place) => {
    const offset = CLUSTER_PLACES[place]!;
    return { q: centre.q + offset.q, r: centre.r + offset.r };
  });
}

describe("packageCells", () => {
  test("rings the anchor clockwise from its right", () => {
    expect(packageCells(2)).toEqual([
      { q: 1, r: 0 },
      { q: 0, r: 1 },
    ]);
  });

  test("fills the first ring before the second, each package touching the anchor or the ring inside", () => {
    const cells = packageCells(8);
    expect(cells.map((cell) => stepsBetween(cell, ANCHOR))).toEqual([1, 1, 1, 1, 1, 1, 2, 2]);
    expect(new Set(cells.map(keyOf)).size).toBe(8);
    expect(cells.some((cell) => keyOf(cell) === keyOf(ANCHOR))).toBe(false);
  });
});

describe("CLUSTER_PLACES", () => {
  test("goes round as hexpunk's honeycomb cluster fills: centre, then each ring from the upper left, clockwise", () => {
    expect(CLUSTER_PLACES.slice(0, 8).map(keyOf)).toEqual([
      "0,0",
      "0,-1",
      "1,-1",
      "1,0",
      "0,1",
      "-1,1",
      "-1,0",
      "0,-2",
    ]);
    expect(CLUSTER_PLACES.at(-1)).toEqual({ q: -1, r: -1 });
    expect(CLUSTER_PLACES).toHaveLength(19);
  });
});

describe("examplePlaces", () => {
  // The package lies to the cluster's left: place 6 faces it, place 3 is directly away.
  const LEFT = { q: -1, r: 0 };

  test("takes the place directly away from the package first", () => {
    expect(examplePlaces(LEFT, 1)).toEqual([3]);
  });

  test("then the places either side of it, then the next two, in the cluster's order", () => {
    expect(examplePlaces(LEFT, 3)).toEqual([2, 3, 4]);
    expect(examplePlaces(LEFT, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  test("leaves the place facing the package to last", () => {
    expect(examplePlaces(LEFT, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    for (let count = 1; count <= 5; count += 1) {
      expect(examplePlaces(LEFT, count)).not.toContain(6);
    }
  });

  test("goes on into the next ring as hexpunk fills it, past six", () => {
    expect(examplePlaces(LEFT, 8)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test("turns with the package: from the upper left, the lower right comes first", () => {
    expect(examplePlaces({ q: 0, r: -1 }, 3)).toEqual([3, 4, 5]);
  });
});

describe("examplesCluster", () => {
  test("puts each cluster two cells out, its examples on its far side from the package", () => {
    const two = packageCells(2);
    expect(examplesCluster(two[0]!, two, 1)).toEqual({ centre: { q: 3, r: 0 }, places: [3] });
    expect(examplesCluster(two[1]!, two, 3)).toEqual({ centre: { q: 0, r: 3 }, places: [3, 4, 5] });
  });

  for (const count of [2, 6, 18]) {
    test(`keeps an empty cell between every filled cell and every package, with ${count} packages`, () => {
      const packages = packageCells(count);
      for (const picked of packages) {
        for (const examples of [1, 3, 5, 6, 9]) {
          const { centre, places } = examplesCluster(picked, packages, examples);
          const filled = filledBy(centre, places);
          for (const cell of filled) {
            for (const other of [ANCHOR, ...packages]) {
              expect(stepsBetween(cell, other)).toBeGreaterThanOrEqual(2);
            }
          }
          // The Examples hex itself is never touching the package, and has an example for each link.
          expect(stepsBetween(centre, picked)).toBeGreaterThanOrEqual(2);
          expect(places).toHaveLength(examples);
        }
      }
    });
  }

  test("goes a step further out when six examples fill the place facing the package", () => {
    const two = packageCells(2);
    expect(stepsBetween(examplesCluster(two[0]!, two, 5).centre, two[0]!)).toBe(2);
    expect(stepsBetween(examplesCluster(two[0]!, two, 6).centre, two[0]!)).toBe(3);
  });

  test("goes out past the second ring for a package on the first, when there is one", () => {
    const eight = packageCells(8);
    expect(stepsBetween(examplesCluster(eight[0]!, eight, 3).centre, ANCHOR)).toBe(4);
    const picked = eight[6]!;
    const { centre } = examplesCluster(picked, eight, 3);
    expect(stepsBetween(centre, picked)).toBe(2);
  });
});

describe("toPage", () => {
  test("places a cell in cell widths, a row down half a width across", () => {
    expect(toPage({ q: 1, r: 0 })).toEqual([1, 0]);
    const [x, y] = toPage({ q: 0, r: 1 });
    expect(x).toBe(0.5);
    expect(y).toBeCloseTo(Math.sqrt(3) / 2, 10);
  });
});
