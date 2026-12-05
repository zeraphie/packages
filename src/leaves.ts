/**
 * ─ The leaves of a book ─
 *
 * A book's arithmetic, without a browser. Pages are numbered from 0,
 * two to a spread. A leaf is one sheet: leaf `n` lies between spread
 * `n - 1` and spread `n`, with the right page of the one on its front
 * and the left page of the other on its back. The first leaf has only
 * a back and the last may have only a front.
 */

/** How many spreads a book of so many pages has; never fewer than one. */
export function spreadCount(pages: number): number {
  return Math.max(1, Math.ceil(pages / 2));
}

/** How many leaves a book of so many pages has: one between each two spreads, and one at each end. */
export function leafCount(pages: number): number {
  return spreadCount(pages) + 1;
}

/** The pages on a leaf, front and back; undefined where the book has no such page. */
export function leafPages(
  leaf: number,
  pages: number
): { readonly front: number | undefined; readonly back: number | undefined } {
  const front = 2 * leaf - 1;
  const back = 2 * leaf;
  return {
    front: front >= 0 && front < pages ? front : undefined,
    back: back < pages ? back : undefined,
  };
}

/** The pages lying open at a spread. */
export function openPages(spread: number, pages: number): number[] {
  return [2 * spread, 2 * spread + 1].filter((page) => page < pages);
}

/**
 * The leaves that turn between two spreads, in the order they lift: turning forward lifts the
 * nearest leaf on the right first, turning back the nearest on the left.
 */
export function leavesBetween(from: number, to: number): number[] {
  const leaves: number[] = [];
  for (let leaf = from + 1; leaf <= to; leaf++) {
    leaves.push(leaf);
  }
  for (let leaf = from; leaf > to; leaf--) {
    leaves.push(leaf);
  }
  return leaves;
}

/** A turn under way. */
export interface Turn {
  /** The leaves turning, in the order they lift. */
  readonly leaves: readonly number[];
  readonly dir: 1 | -1;
  /** How far the turn has gone its own way, 0 to 1. */
  readonly progress: number;
}

/** Where a leaf is at a moment. */
export interface LeafPose {
  /** How far over it lies, 0 flat on the right to 1 flat on the left. */
  readonly turned: number;
  /** Its place in the pile, from 1: the higher lies over the lower. */
  readonly depth: number;
  readonly isTurning: boolean;
}

/**
 * Where a leaf is, with the book open at a spread or a turn under way. On each side the leaf
 * nearest the open pages lies on top. Turning leaves lie over every other, the first to lift on
 * top until they stand upright and the last from then on, so the page that shows is the right one
 * on each side of upright.
 */
export function leafPose(
  leaf: number,
  leaves: number,
  spread: number,
  turn: Turn | undefined
): LeafPose {
  const at = turn?.leaves.indexOf(leaf) ?? -1;
  if (turn !== undefined && at >= 0) {
    const over = turn.progress < 0.5 ? turn.leaves.length - at : at + 1;
    return {
      turned: turn.dir > 0 ? turn.progress : 1 - turn.progress,
      depth: leaves + over,
      isTurning: true,
    };
  }
  const isTurned = turn === undefined ? leaf <= spread : leaf < Math.min(...turn.leaves);
  return { turned: isTurned ? 1 : 0, depth: isTurned ? leaf + 1 : leaves - leaf, isTurning: false };
}
