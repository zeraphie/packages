/**
 * ─ The home page's flat-top lattice ─
 *
 * The home page's hexes are flat-top: a point to the left and one to the
 * right, a flat side above and below. They sit in columns, each column
 * a hex and a half apart so neighbours share a side, and every odd
 * column half a row lower. A cell is named by its column and its row.
 */

/** A cell on the home page's flat-top lattice; an odd column sits half a row lower than an even one. */
export interface HexCell {
  readonly column: number;
  readonly row: number;
}

/** A point in the home page's world, in pixels: right is +x, down is +y. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

// A flat-top hex is two radii wide and √3 radii tall.
const ROW_HEIGHTS = Math.sqrt(3);

// Columns overlap by half a radius, so each is a radius and a half from the last.
const COLUMN_WIDTHS = 1.5;

/** How far apart two rows of a column are, for hexes of a radius. */
export function rowHeight(radius: number): number {
  return ROW_HEIGHTS * radius;
}

/** How far across a column sits from the world's left, for hexes of a radius. */
export function columnX(column: number, radius: number): number {
  return column * COLUMN_WIDTHS * radius;
}

/**
 * The centre of a cell, for hexes of a radius: column 0, row 0 is the world's origin.
 *
 * @param radius - From a hex's centre to any of its points, in pixels.
 */
export function cellCentre(cell: HexCell, radius: number): Point {
  const isLower = Math.abs(cell.column) % 2 === 1;
  return {
    x: columnX(cell.column, radius),
    y: rowHeight(radius) * (cell.row + (isLower ? 0.5 : 0)),
  };
}

/** The point at a cell's left, where a tether arrives. */
export function leftPoint(cell: HexCell, radius: number): Point {
  const centre = cellCentre(cell, radius);
  return { x: centre.x - radius, y: centre.y };
}

/** The point at a cell's right, where a tether leaves. */
export function rightPoint(cell: HexCell, radius: number): Point {
  const centre = cellCentre(cell, radius);
  return { x: centre.x + radius, y: centre.y };
}
