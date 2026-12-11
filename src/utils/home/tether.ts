/**
 * ─ A tether between two hexes ─
 *
 * A tether joins a hex to one in the next level: a curve from the first
 * hex's right point to the second's left point, leaving and arriving
 * level, as a wire does between two nodes.
 */

import { type HexCell, leftPoint, type Point, rightPoint } from "./lattice.js";

/** A tether as a cubic curve: where it starts and ends, and the handle that bends it at each end. */
export interface Tether {
  readonly start: Point;
  readonly startHandle: Point;
  readonly endHandle: Point;
  readonly end: Point;
}

// The least a handle reaches, in radii, so a short tether still leaves level: the design's 60px
// for a hex of 64px.
const LEAST_REACH = 60 / 64;

/**
 * The tether from one hex to another in a level to its right: from the first's right point to
 * the second's left point, each handle reaching level toward the other end by half the gap.
 *
 * @param radius - From a hex's centre to any of its points, in pixels.
 */
export function tetherBetween(from: HexCell, to: HexCell, radius: number): Tether {
  const start = rightPoint(from, radius);
  const end = leftPoint(to, radius);
  const reach = Math.max(LEAST_REACH * radius, (end.x - start.x) / 2);
  return {
    start,
    startHandle: { x: start.x + reach, y: start.y },
    endHandle: { x: end.x - reach, y: end.y },
    end,
  };
}

/**
 * A tether as SVG path data, its points counted from an origin.
 *
 * @param origin - The world point the path's own 0, 0 stands at.
 */
export function tetherPath(tether: Tether, origin: Point): string {
  const at = (point: Point): string => `${point.x - origin.x} ${point.y - origin.y}`;
  return `M${at(tether.start)} C${at(tether.startHandle)} ${at(tether.endHandle)} ${at(tether.end)}`;
}
