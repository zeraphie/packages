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
export type PageTurnerPagesPerView = 1 | 2;

/** How many pages lie open at once in so much room: two when two of the least page width fit. */
export function pagesToShow(room: number, leastPageWidth: number): PageTurnerPagesPerView {
  return room >= 2 * leastPageWidth ? 2 : 1;
}

/** How many spreads a book of so many pages has; never fewer than one. */
export function spreadCount(pages: number, perView: PageTurnerPagesPerView): number {
  return Math.max(1, Math.ceil(pages / perView));
}

/** How many leaves a book of so many pages has: one between each two spreads, and one at each end. */
export function leafCount(pages: number, perView: PageTurnerPagesPerView): number {
  return spreadCount(pages, perView) + 1;
}

/** The pages on a leaf, front and back; undefined where the book has no such page. */
export function leafPages(
  leaf: number,
  pages: number,
  perView: PageTurnerPagesPerView
): { readonly front: number | undefined; readonly back: number | undefined } {
  const front = perView === 2 ? 2 * leaf - 1 : leaf - 1;
  const back = 2 * leaf;
  return {
    front: front >= 0 && front < pages ? front : undefined,
    back: perView === 2 && back < pages ? back : undefined,
  };
}

/**
 * Whether a book ends on a blank page: two pages lie open and its pages are odd in number, so its
 * last page has an empty side beside it. The blank is the front of the last leaf.
 */
export function endsOnBlank(pages: number, perView: PageTurnerPagesPerView): boolean {
  return perView === 2 && pages % 2 === 1;
}

/** The spread a page lies open at. */
export function spreadOf(page: number, perView: PageTurnerPagesPerView): number {
  return Math.floor(page / perView);
}

/** The first page lying open at a spread. */
export function firstPageOf(spread: number, perView: PageTurnerPagesPerView): number {
  return spread * perView;
}

/** The pages lying open at a spread, from 0: two, or one where one lies open or the book ends. */
export function pagesOpenAt(
  spread: number,
  pages: number,
  perView: PageTurnerPagesPerView
): readonly number[] {
  const first = firstPageOf(spread, perView);
  const open: number[] = [];
  for (let page = first; page < Math.min(pages, first + perView); page += 1) {
    open.push(page);
  }
  return open;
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
export function leafAngle(turned: number, perView: PageTurnerPagesPerView): number {
  if (perView === 2) {
    return -180 * turned;
  }
  return turned <= OVER_THE_TOP
    ? (180 * turned) / OVER_THE_TOP
    : 180 + (180 * (turned - OVER_THE_TOP)) / (1 - OVER_THE_TOP);
}

/** Whether a leaf has gone over the top and behind the book, where the pages still open hide it. */
export function isBehind(turned: number, perView: PageTurnerPagesPerView): boolean {
  return perView === 1 && turned > OVER_THE_TOP;
}

/** How far over a leaf let go must lie to fall on rather than back: upright. */
export function uprightAt(perView: PageTurnerPagesPerView): number {
  return perView === 2 ? 0.5 : OVER_THE_TOP / 2;
}

/** A turn under way. */
export interface Turn {
  /** The leaves turning, in the order they lift. */
  readonly leaves: readonly number[];
  readonly dir: 1 | -1;
  /** How far the turn has gone its own way, 0 to 1. */
  readonly progress: number;
  /** How long after one leaf the next lifts, as a share of one leaf's turn; they turn as one at 0. */
  readonly gap?: number;
  /** How each leaf's own share of the turn is eased; none when the turn's progress is eased already. */
  readonly ease?: (t: number) => number;
}

/**
 * How far one of several leaves turning together has gone its own way, 0 to 1, when the whole turn
 * has gone `progress`. Each lifts `gap` of a leaf's turn after the one before, so the whole turn is
 * that much longer for every leaf after the first.
 */
export function fannedProgress(progress: number, at: number, count: number, gap: number): number {
  // The ends are exact, whatever the arithmetic between them rounds to.
  if (progress <= 0 || progress >= 1) {
    return progress <= 0 ? 0 : 1;
  }
  return Math.max(0, Math.min(1, progress * (1 + gap * (count - 1)) - at * gap));
}

/** How long a turn of several leaves lasts, in turns of one leaf. */
export function fannedLength(count: number, gap: number): number {
  return 1 + gap * Math.max(0, count - 1);
}

/** Where a leaf is at a moment. */
export interface LeafPose {
  /** How far over it lies, 0 flat where it started to 1 flat where it ends. */
  readonly turned: number;
  /** Its place in the pile, from 1: the higher lies over the lower. */
  readonly depth: number;
  readonly isTurning: boolean;
}

/** How far over the leaf at a place in a turn's order lies, 0 to 1. */
function turnedIn(turn: Turn, at: number): number {
  const own = fannedProgress(turn.progress, at, turn.leaves.length, turn.gap ?? 0);
  const eased = turn.ease === undefined ? own : turn.ease(own);
  return turn.dir > 0 ? eased : 1 - eased;
}

/**
 * Where a leaf is, with the book open at a spread or a turn under way. Among leaves lying flat,
 * the one nearest the open pages is on top of its side. A leaf in the air lies over every flat
 * one, and of several in the air the nearer upright lies over the further, as leaves fanned on
 * one hinge do. Leaves turning as one count the first to lift as nearer until they stand upright,
 * and the last from then on, so the page that shows is the right one on each side of upright.
 */
export function leafPose(
  leaf: number,
  leaves: number,
  spread: number,
  turn: Turn | undefined,
  perView: PageTurnerPagesPerView
): LeafPose {
  const at = turn?.leaves.indexOf(leaf) ?? -1;
  if (turn === undefined || at < 0) {
    const isTurned = turn === undefined ? leaf <= spread : leaf < Math.min(...turn.leaves);
    return {
      turned: isTurned ? 1 : 0,
      depth: isTurned ? leaf + 1 : leaves - leaf,
      isTurning: false,
    };
  }
  const turned = turnedIn(turn, at);
  if (turned === 0 || turned === 1) {
    return { turned, depth: turned === 1 ? leaf + 1 : leaves - leaf, isTurning: true };
  }
  const upright = uprightAt(perView);
  const mine = Math.abs(turned - upright);
  let under = 0;
  turn.leaves.forEach((_, other) => {
    const theirs = turnedIn(turn, other);
    if (other === at || theirs === 0 || theirs === 1) {
      return;
    }
    const far = Math.abs(theirs - upright);
    const isFurther = far > mine || (far === mine && (turned < upright ? other > at : other < at));
    if (isFurther) {
      under += 1;
    }
  });
  return { turned, depth: leaves + 1 + under, isTurning: true };
}
