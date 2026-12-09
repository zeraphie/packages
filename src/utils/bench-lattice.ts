/**
 * ─ Where the bench's hexes sit ─
 *
 * The bench is a hex world seen from its middle, where the Packages
 * anchor sits. The packages ring it, each touching it. A picked
 * package's Examples cluster goes further out the same way, and its Docs
 * cluster out on the next side round, each cluster's cells on the far
 * side of its centre from the package, so each tether meets its hex with
 * nothing in its way. An empty cell always lies between a cluster's
 * cells and the package, the anchor or the other cluster, as izelya.me's
 * clusters stand clear of their seed. hexpunk's honeycomb cluster places
 * its children by their order alone, so the places facing the package
 * are taken by empty ones.
 */

/** A cell on hexpunk's pointy-top axial lattice. */
export interface AxialCell {
  readonly q: number;
  readonly r: number;
}

/** The cell in the middle, where the Packages anchor sits. */
export const ANCHOR: AxialCell = { q: 0, r: 0 };

// The six neighbours of a cell, clockwise from the one to its right.
const SIDES: readonly AxialCell[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
];

/** The cells the packages take round the anchor: its first ring, then the next, each going round clockwise from its right. */
export function packageCells(count: number): AxialCell[] {
  const cells: AxialCell[] = [];
  for (let ring = 1; cells.length < count; ring += 1) {
    const around = ringOf(ANCHOR, ring);
    cells.push(...around.slice(2 * ring), ...around.slice(0, 2 * ring));
  }
  return cells.slice(0, count);
}

/** Where one of a picked package's clusters sits: its centre, and the places in it its cells take. */
export interface BenchCluster {
  readonly centre: AxialCell;
  /** The places, in hexpunk's honeycomb order, ascending: 1 to 6 round the centre, then the ring past it. */
  readonly places: number[];
}

/** The places in a hexpunk honeycomb cluster, in the order it fills them: its centre, then each ring clockwise from the upper left. */
export const CLUSTER_PLACES: readonly AxialCell[] = [
  ANCHOR,
  ...ringOf(ANCHOR, 1),
  ...ringOf(ANCHOR, 2),
];

/** Where a picked package's Examples cluster sits: out from the anchor the way the package lies, two cells past the outermost package, or as much further as keeps its filled cells clear of every package. */
export function examplesCluster(
  picked: AxialCell,
  packages: readonly AxialCell[],
  count: number
): BenchCluster {
  return clearCluster(picked, sideAway(picked), packages, [ANCHOR, ...packages], count);
}

/** Where a picked package's Docs cluster sits: out from the package on the side next round clockwise from its Examples cluster's, as near as keeps its filled cells clear of the anchor, every package and the Examples cluster's cells. */
export function docsCluster(
  picked: AxialCell,
  packages: readonly AxialCell[],
  examples: BenchCluster | undefined,
  count: number
): BenchCluster {
  const away = SIDES.indexOf(sideAway(picked));
  const side = SIDES[(away + 1) % SIDES.length] ?? sideAway(picked);
  const examplesCells = examples === undefined ? [] : filledCells(examples);
  return clearCluster(picked, side, packages, [ANCHOR, ...packages, ...examplesCells], count);
}

/** The cells a cluster fills: its centre, and each place its cells take. */
export function filledCells({ centre, places }: BenchCluster): AxialCell[] {
  return [0, ...places].map((place) => {
    const offset = CLUSTER_PLACES[place] ?? ANCHOR;
    return { q: centre.q + offset.q, r: centre.r + offset.r };
  });
}

/** A cluster out from a package along one side, its cells on its far side from the package: two cells past the outermost package, or as much further as keeps each filled cell clear of every cell it must not touch. */
function clearCluster(
  picked: AxialCell,
  side: AxialCell,
  packages: readonly AxialCell[],
  avoided: readonly AxialCell[],
  count: number
): BenchCluster {
  const places = examplePlaces({ q: -side.q, r: -side.r }, count);
  const outermost = Math.max(...packages.map((cell) => stepsFrom(ANCHOR, cell)));
  for (let steps = outermost - stepsFrom(ANCHOR, picked) + 2; ; steps += 1) {
    const centre = { q: picked.q + steps * side.q, r: picked.r + steps * side.r };
    // Touching nothing leaves an empty cell between each filled cell and every avoided one.
    const isClear = filledCells({ centre, places }).every((cell) =>
      avoided.every((other) => stepsFrom(cell, other) >= 2)
    );
    if (isClear) {
      return { centre, places };
    }
  }
}

/** The places a cluster's cells take, given the side of its centre that faces the package: the one directly away first, then out round the ring, the facing one last. */
export function examplePlaces(toward: AxialCell, count: number): number[] {
  // The first ring's places, 1 to 6, as indexes 0 to 5.
  const facing = CLUSTER_PLACES.slice(1, 7).findIndex(
    (side) => side.q === toward.q && side.r === toward.r
  );
  const away = (facing + 3) % 6;
  // Directly away, then each pair a step further round, then the side facing the package.
  const byPreference = [0, 1, -1, 2, -2, 3].map((turn) => (away + turn + 6) % 6);
  const ring = byPreference.slice(0, Math.min(count, 6)).map((index) => index + 1);
  const beyond = Array.from(
    { length: Math.max(0, Math.min(count, CLUSTER_PLACES.length - 1) - 6) },
    (_, at) => 7 + at
  );
  return [...ring.sort((a, b) => a - b), ...beyond];
}

/** How many steps apart two cells are on the lattice. */
function stepsFrom(a: AxialCell, b: AxialCell): number {
  const q = a.q - b.q;
  const r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

/** The side of a package that faces furthest from the anchor. */
function sideAway(picked: AxialCell): AxialCell {
  const [dx, dy] = toPage(picked);
  const along = (side: AxialCell): number => {
    const [sx, sy] = toPage(side);
    return sx * dx + sy * dy;
  };
  return SIDES.reduce((best, side) => (along(side) > along(best) ? side : best));
}

/** The cells a ring round a centre holds, clockwise from its upper-left corner. */
function ringOf(centre: AxialCell, ring: number): AxialCell[] {
  const cells: AxialCell[] = [];
  // Start at the ring's upper-left corner, then walk each of the six sides in turn.
  let cell = { q: centre.q + SIDES[4]!.q * ring, r: centre.r + SIDES[4]!.r * ring };
  for (const side of SIDES) {
    for (let step = 0; step < ring; step += 1) {
      cells.push(cell);
      cell = { q: cell.q + side.q, r: cell.r + side.r };
    }
  }
  return cells;
}

/** A cell's place on the page, in cell widths from the lattice's origin: right is +x, down is +y. */
export function toPage(cell: AxialCell): [number, number] {
  return [cell.q + cell.r / 2, (cell.r * Math.sqrt(3)) / 2];
}
