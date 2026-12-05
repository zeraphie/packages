/**
 * ─ The leaves of a book ─
 *
 * A book's arithmetic, without a browser. Pages are numbered from 0.
 * A spread is what lies open at once: two pages, or one where two do
 * not fit. A leaf is one sheet: leaf `n` lies between spread `n - 1`
 * and spread `n`. With two pages open it has the right page of the one
 * on its front and the left page of the other on its back; with one
 * page open it has that page on its front and nothing on its back,
 * and turns as a notebook's does: up from the bottom, over the top
 * edge, and round behind the book.
 */

/** How many pages lie open at once. */
export type PerView = 1 | 2;

/** How many pages lie open at once in so much room: two when two of the least page width fit. */
export function pagesToShow(room: number, leastPageWidth: number): PerView {
  return room >= 2 * leastPageWidth ? 2 : 1;
}

/** How many spreads a book of so many pages has; never fewer than one. */
export function spreadCount(pages: number, perView: PerView): number {
  return Math.max(1, Math.ceil(pages / perView));
}

/** How many leaves a book of so many pages has: one between each two spreads, and one at each end. */
export function leafCount(pages: number, perView: PerView): number {
  return spreadCount(pages, perView) + 1;
}

/** The pages on a leaf, front and back; undefined where the book has no such page. */
export function leafPages(
  leaf: number,
  pages: number,
  perView: PerView
): { readonly front: number | undefined; readonly back: number | undefined } {
  const front = perView === 2 ? 2 * leaf - 1 : leaf - 1;
  const back = 2 * leaf;
  return {
    front: front >= 0 && front < pages ? front : undefined,
    back: perView === 2 && back < pages ? back : undefined,
  };
}

/** The spread a page lies open at. */
export function spreadOf(page: number, perView: PerView): number {
  return Math.floor(page / perView);
}

/** The first page lying open at a spread. */
export function firstPageOf(spread: number, perView: PerView): number {
  return spread * perView;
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

/**
 * The share of a one-page turn a leaf spends swinging up and over the top edge. The rest takes it
 * on round behind the book, where a pointer cannot follow.
 */
export const OVER_THE_TOP = 0.6;

/**
 * The angle a leaf stands at, in degrees, for how far over it lies, 0 to 1. With two pages open it
 * swings half a circle about the spine, from the right to the left. With one it swings about the
 * top edge toward the eye: half a circle over the top by {@link OVER_THE_TOP}, then the other half
 * round behind the book.
 */
export function leafAngle(turned: number, perView: PerView): number {
  if (perView === 2) {
    return -180 * turned;
  }
  return turned <= OVER_THE_TOP
    ? (180 * turned) / OVER_THE_TOP
    : 180 + (180 * (turned - OVER_THE_TOP)) / (1 - OVER_THE_TOP);
}

/** Whether a leaf has gone over the top and behind the book, where the pages still open hide it. */
export function isBehind(turned: number, perView: PerView): boolean {
  return perView === 1 && turned > OVER_THE_TOP;
}

/** How far over a leaf let go must lie to fall on rather than back: upright. */
export function uprightAt(perView: PerView): number {
  return perView === 2 ? 0.5 : OVER_THE_TOP / 2;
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
