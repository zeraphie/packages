/**
 * ─ The page turner ─
 *
 * A book whose pages turn like paper. It is given an element to be the
 * book and the pages in reading order, and turns them by a call, the
 * turning keys, or a corner dragged: a drag turns the leaf as far as
 * the pointer, and finishes or falls back at halfway. Two pages lie
 * open where two of the least page width fit the room the book is in,
 * and one where they do not. Focus that moves onto a page not lying
 * open turns the book to it, so Tab walks through every page.
 */

import { dirForCorner, dragTurned, type TurnGeometry } from "./drag.js";
import { buildHinge, type Hinge } from "./hinge.js";
import { isForControl, keyIntent } from "./keys.js";
import {
  firstPageOf,
  leafCount,
  leavesBetween,
  pagesToShow,
  spreadCount,
  spreadOf,
  uprightAt,
  type PerView,
  type Turn,
} from "./leaves.js";
import { isMotionReduced } from "./motion.js";
import { DEFAULT_OPTIONS, type PageTurnerOptions } from "./options.js";
import { adoptStyles } from "./styles.js";
import { EASES, turnDuration } from "./timing.js";

/**
 * What a `z-page-turn` event carries: the spread now lying open, from 0, how many there are, and
 * how many pages lie open at once.
 */
export interface PageTurnDetail {
  readonly spread: number;
  readonly spreads: number;
  readonly perView: PerView;
}

const CORNERS = ["tl", "tr", "bl", "br"] as const;

/** A turn under way, and the spreads it goes between. */
interface Turning extends Turn {
  readonly from: number;
  readonly to: number;
}

/** The room an element gives what is inside it, in pixels across. */
function roomIn(element: Element): number {
  const style = getComputedStyle(element);
  return (
    element.clientWidth -
    Number.parseFloat(style.paddingLeft) -
    Number.parseFloat(style.paddingRight)
  );
}

/**
 * A book whose pages turn like paper, each leaf the pages themselves.
 *
 * It sends `z-page-turn` from the book, with a {@link PageTurnDetail}, each time another spread
 * comes to lie open, and when the book goes between two pages open and one.
 */
export class PageTurner {
  private readonly options: PageTurnerOptions;
  private hinge: Hinge;
  private readonly corners: readonly HTMLElement[];
  private readonly room = new ResizeObserver(() => this.fit());
  private shows: PerView;
  private open = 0;
  private turning: Turning | undefined;
  /** The spread focus moved to during a turn, to turn to once it lands. */
  private wanted: number | undefined;

  /**
   * @param book - The element that becomes the book. It must be in a document, inside an element
   *   whose width is its own: that width is the room the book has.
   * @param pages - The pages in reading order. They are moved onto the leaves.
   * @param options - Any options to set apart from the ones it starts with.
   */
  constructor(
    private readonly book: HTMLElement,
    private readonly pages: readonly HTMLElement[],
    options: Partial<PageTurnerOptions> = {}
  ) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    adoptStyles(book.getRootNode() as Document | ShadowRoot);
    book.classList.add("zpt-book");
    book.style.setProperty("--zpt-corner-tint", String(this.options.cornerTint));
    this.shows = this.fitting();
    this.hinge = buildHinge(book, pages, this.shows);
    this.corners = CORNERS.map((name) => {
      const corner = document.createElement("div");
      corner.className = "zpt-corner";
      corner.dataset["corner"] = name;
      corner.addEventListener("pointerdown", this.grab);
      return corner;
    });
    book.append(...this.corners);
    book.addEventListener("keydown", this.key);
    book.addEventListener("focusin", this.follow);
    if (book.parentElement !== null) {
      this.room.observe(book.parentElement);
    }
    this.settle();
  }

  /** The spread lying open, from 0. */
  get spread(): number {
    return this.open;
  }

  /** How many spreads the book has. */
  get spreads(): number {
    return spreadCount(this.pages.length, this.shows);
  }

  /** How many pages lie open at once. */
  get perView(): PerView {
    return this.shows;
  }

  /** Turns to a spread; past either end it turns to the end. Nothing happens during a turn. */
  goTo(spread: number): void {
    const to = Math.max(0, Math.min(spread, this.spreads - 1));
    if (to === this.open || this.turning !== undefined) {
      return;
    }
    if (isMotionReduced()) {
      this.open = to;
      this.settle();
      this.tell();
      return;
    }
    this.begin(to, 0);
    this.play(1);
  }

  /** Turns one spread forward or back. */
  turn(dir: 1 | -1): void {
    this.goTo(this.open + dir);
  }

  /** Takes the book apart: the pages go back into the book's element as they were given. */
  destroy(): void {
    this.turning = undefined;
    this.room.disconnect();
    this.book.removeEventListener("keydown", this.key);
    this.book.removeEventListener("focusin", this.follow);
    for (const corner of this.corners) {
      corner.remove();
    }
    this.hinge.destroy();
    this.book.classList.remove("zpt-book");
    this.book.style.removeProperty("--zpt-corner-tint");
    this.book.style.removeProperty("--zpt-book-most");
  }

  /** How many pages the room shows, and the book capped at so many of the widest page. */
  private fitting(): PerView {
    const parent = this.book.parentElement;
    const shows = parent === null ? 2 : pagesToShow(roomIn(parent), this.options.leastPageWidth);
    this.book.style.setProperty("--zpt-book-most", `${shows * this.options.mostPageWidth}px`);
    return shows;
  }

  /** Builds the book again when the room comes to show one page for two, or two for one. */
  private fit(): void {
    const page = firstPageOf(this.open, this.shows);
    const shows = this.fitting();
    if (shows === this.shows) {
      return;
    }
    this.turning = undefined;
    this.wanted = undefined;
    this.hinge.destroy();
    this.shows = shows;
    this.open = spreadOf(page, shows);
    this.hinge = buildHinge(this.book, this.pages, shows);
    // The corners stay the last of the book's children, after the new leaves.
    this.book.append(...this.corners);
    this.settle();
    this.tell();
  }

  private begin(to: number, progress: number): void {
    const from = this.open;
    this.turning = { from, to, leaves: leavesBetween(from, to), dir: to > from ? 1 : -1, progress };
    this.settle();
  }

  /** Lays the book out as it now stands: its leaves, and which corners turn. */
  private settle(): void {
    this.hinge.pose(this.open, this.turning, this.options.shade);
    for (const corner of this.corners) {
      const to = this.open + dirForCorner(corner.dataset["corner"] ?? "", this.shows);
      corner.toggleAttribute("data-turns", to >= 0 && to < this.spreads);
      // Over every leaf, turning ones too.
      corner.style.setProperty(
        "--zpt-depth",
        String(leafCount(this.pages.length, this.shows) * 2 + 1)
      );
    }
  }

  private setProgress(progress: number): void {
    if (this.turning !== undefined) {
      this.turning = { ...this.turning, progress };
      this.hinge.pose(this.open, this.turning, this.options.shade);
    }
  }

  /** Plays the turn under way to its end or back to its start, then lets the book rest there. */
  private play(target: 0 | 1): void {
    const start = this.turning?.progress ?? 0;
    const duration = turnDuration(Math.abs(target - start), this.options.duration);
    const ease = EASES[this.options.ease];
    const startAt = performance.now();
    const tick = (now: number) => {
      const turning = this.turning;
      if (turning === undefined) {
        return;
      }
      const t = Math.min(1, (now - startAt) / duration);
      this.setProgress(start + (target - start) * ease(t));
      if (t < 1) {
        requestAnimationFrame(tick);
        return;
      }
      this.turning = undefined;
      const landed = target === 1 ? turning.to : turning.from;
      const hasTurned = landed !== this.open;
      this.open = landed;
      this.settle();
      if (hasTurned) {
        this.tell();
      }
      const wanted = this.wanted;
      this.wanted = undefined;
      if (wanted !== undefined) {
        this.goTo(wanted);
      }
    };
    requestAnimationFrame(tick);
  }

  private tell(): void {
    this.book.dispatchEvent(
      new CustomEvent<PageTurnDetail>("z-page-turn", {
        detail: { spread: this.open, spreads: this.spreads, perView: this.shows },
        bubbles: true,
        composed: true,
      })
    );
  }

  /** Turns to the page focus has moved onto; during a turn, once it lands. */
  private readonly follow = (event: FocusEvent): void => {
    const path = event.composedPath();
    const page = this.pages.findIndex((candidate) => path.includes(candidate));
    if (page < 0) {
      return;
    }
    if (this.turning === undefined) {
      this.goTo(spreadOf(page, this.shows));
    } else {
      this.wanted = spreadOf(page, this.shows);
    }
  };

  private readonly key = (event: KeyboardEvent): void => {
    if (isForControl(event)) {
      return;
    }
    const intent = keyIntent(event.key, event.shiftKey);
    if (intent === null) {
      return;
    }
    event.preventDefault();
    if (intent === "home") {
      this.goTo(0);
    } else if (intent === "end") {
      this.goTo(this.spreads - 1);
    } else {
      this.turn(intent === "forward" ? 1 : -1);
    }
  };

  private readonly grab = (event: PointerEvent): void => {
    const corner = event.currentTarget;
    if (!(corner instanceof HTMLElement) || this.turning !== undefined || isMotionReduced()) {
      return;
    }
    const dir = dirForCorner(corner.dataset["corner"] ?? "", this.shows);
    const to = this.open + dir;
    if (to < 0 || to >= this.spreads) {
      return;
    }
    event.preventDefault();
    const box = this.book.getBoundingClientRect();
    const geometry: TurnGeometry = {
      isSpread: this.shows === 2,
      dir,
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
    };
    // The turn's own progress, from how far over the pointer holds the leaf.
    const at = (moved: PointerEvent) => {
      const turned = dragTurned(geometry, moved.clientX, moved.clientY);
      return dir > 0 ? turned : 1 - turned;
    };
    this.begin(to, at(event));
    corner.setPointerCapture(event.pointerId);
    corner.toggleAttribute("data-held", true);
    const move = (moved: PointerEvent) => this.setProgress(at(moved));
    const end = () => {
      corner.removeEventListener("pointermove", move);
      corner.removeEventListener("pointerup", end);
      corner.removeEventListener("pointercancel", end);
      corner.toggleAttribute("data-held", false);
      // Let go past upright it falls on; short of it, back.
      const upright = uprightAt(this.shows);
      const progress = this.turning?.progress ?? 0;
      this.play(progress > (dir > 0 ? upright : 1 - upright) ? 1 : 0);
    };
    corner.addEventListener("pointermove", move);
    corner.addEventListener("pointerup", end);
    corner.addEventListener("pointercancel", end);
  };
}
