/**
 * ─ A leaf dragged ─
 *
 * A drag's arithmetic, without a browser: which way a corner turns,
 * how far the pointer has turned the leaf, and when a leaf dragged
 * over and back takes the mirrored shape.
 */

import { OVER_THE_TOP } from "./leaves.js";
import type { PageTurnerShape } from "./options.js";

/** Which way a corner turns: right or left of the spine on a spread, bottom or top of one page. */
export function dirForCorner(corner: string, perView: number): 1 | -1 {
  if (perView > 1) {
    return corner.endsWith("r") ? 1 : -1;
  }
  return corner.startsWith("b") ? 1 : -1;
}

/** One turn's fixed geometry, as the drag needs it. */
export interface TurnGeometry {
  readonly isSpread: boolean;
  readonly dir: 1 | -1;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const degrees = (cosine: number) => (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;

/**
 * How far a dragged leaf has turned, 0 to 1. The pointer rides the leaf's free edge, so the turn
 * is the angle recovered from where it is: around the spine on a spread, over the top edge on one
 * page. A pointer past the edge stays on the arc.
 */
export function dragProgress(geometry: TurnGeometry, x: number, y: number): number {
  const sign = geometry.dir > 0 ? 1 : -1;
  if (geometry.isSpread) {
    const half = geometry.width / 2;
    const spine = geometry.left + half;
    return degrees(((x - spine) / half) * sign) / 180;
  }
  return degrees(((y - geometry.top) / geometry.height) * sign) / 180;
}

/**
 * How far over a dragged leaf lies, 0 to 1, with the pointer riding its free edge. An arc's edge
 * goes round the hinge, so the turn is the angle the pointer is at; a peel's edge runs straight
 * across the book, so the turn is how far across the pointer is. On one page the pointer can take
 * the leaf up and over the top, and no further: round behind the book it goes alone.
 */
export function dragTurned(
  geometry: TurnGeometry,
  x: number,
  y: number,
  shape: PageTurnerShape
): number {
  const reach = geometry.isSpread ? 1 : OVER_THE_TOP;
  if (shape === "arc") {
    return reach * dragProgress({ ...geometry, dir: 1 }, x, y);
  }
  const from = geometry.isSpread
    ? (x - geometry.left - geometry.width / 2) / (geometry.width / 2)
    : (y - geometry.top) / geometry.height;
  return (reach * (1 - Math.max(-1, Math.min(1, from)))) / 2;
}

/** How far a drag comes back before the leaf turns over, as a share of the turn: past a wobble. */
const COME_BACK = 0.03;

/** The shape a dragged leaf holds, and the furthest its drag has gone the way of that shape. */
export interface Lean {
  /** Whether the leaf bows as a turn back does: the mirror of a turn forward. */
  readonly isMirrored: boolean;
  /** How far of the turn, 0 to 1. */
  readonly far: number;
}

/** The lean a drag starts with: a turn forward from the right, its mirror from the left. */
export function startLean(dir: 1 | -1): Lean {
  return { isMirrored: dir < 0, far: dir > 0 ? 0 : 1 };
}

/**
 * The lean once a drag reaches a point of the turn, 0 to 1. A leaf dragged past `turnOverPast` and
 * then back is being turned back, so it takes the other shape; the same holds the other way round.
 */
export function leanAt(lean: Lean, progress: number, turnOverPast: number): Lean {
  if (!lean.isMirrored) {
    const far = Math.max(lean.far, progress);
    return far > turnOverPast && progress < far - COME_BACK
      ? { isMirrored: true, far: progress }
      : { isMirrored: false, far };
  }
  const far = Math.min(lean.far, progress);
  return far < 1 - turnOverPast && progress > far + COME_BACK
    ? { isMirrored: false, far: progress }
    : { isMirrored: true, far };
}

/** A pointer's place on a drag, and when, in milliseconds. */
export interface DragPoint {
  readonly x: number;
  readonly y: number;
  readonly t: number;
}

/** How far back a drag's last moves are taken for its speed, in milliseconds. */
export const FLICK_WINDOW = 100;

/**
 * How fast a drag was going the turn's way as it was let go, in pixels per millisecond: across to
 * the spine on a spread, up from a bottom corner or down from a top one on one page. Taken over its
 * last {@link FLICK_WINDOW} milliseconds; 0 with fewer than two points in them.
 */
export function speedOnward(geometry: TurnGeometry, points: readonly DragPoint[]): number {
  const last = points.at(-1);
  const first = points.find(({ t }) => last !== undefined && last.t - t <= FLICK_WINDOW);
  if (last === undefined || first === undefined || last.t <= first.t) {
    return 0;
  }
  const moved = geometry.isSpread ? first.x - last.x : first.y - last.y;
  return (moved * geometry.dir) / (last.t - first.t);
}

/**
 * Whether a leaf let go falls on rather than back: past halfway, or flicked on. Halfway is the
 * spine on a spread; on one page, half the book's height from the corner taken.
 */
export function fallsOn(
  geometry: TurnGeometry,
  points: readonly DragPoint[],
  flickSpeed: number
): boolean {
  const from = points[0];
  const at = points.at(-1);
  if (from === undefined || at === undefined) {
    return false;
  }
  const isPastHalfway = geometry.isSpread
    ? (geometry.left + geometry.width / 2 - at.x) * geometry.dir > 0
    : (from.y - at.y) * geometry.dir > geometry.height / 2;
  return isPastHalfway || speedOnward(geometry, points) > flickSpeed;
}
