/**
 * ─ The page turner ─
 *
 * A book whose pages turn like paper. It is given an element to be the
 * book and the pages in reading order, two to a spread, and turns them
 * by a call, the turning keys, or a corner dragged: a drag turns the
 * leaf as far as the pointer, and finishes or falls back at halfway.
 * Focus that moves onto a page not lying open turns the book to it, so
 * Tab walks through every page.
 */

import { dirForCorner, dragProgress, type TurnGeometry } from "./drag.js";
import { buildHinge, type Hinge } from "./hinge.js";
import { isForControl, keyIntent } from "./keys.js";
import { leafCount, leavesBetween, spreadCount, spreadOf, type Turn } from "./leaves.js";
import { isMotionReduced } from "./motion.js";
import { DEFAULT_OPTIONS, type PageTurnerOptions } from "./options.js";
import { adoptStyles } from "./styles.js";
import { EASES, turnDuration } from "./timing.js";

/** What a `z-page-turn` event carries: the spread now lying open, from 0, and how many there are. */
export interface PageTurnDetail {
  readonly spread: number;
  readonly spreads: number;
}

const CORNERS = ["tl", "tr", "bl", "br"] as const;

/** A turn under way, and the spreads it goes between. */
interface Turning extends Turn {
  readonly from: number;
  readonly to: number;
}

/**
 * A book whose pages turn like paper, each leaf the pages themselves.
 *
 * It sends `z-page-turn` from the book, with a {@link PageTurnDetail}, each time another spread
 * comes to lie open.
 */
export class PageTurner {
  private readonly options: PageTurnerOptions;
  private readonly hinge: Hinge;
  private readonly corners: readonly HTMLElement[];
  private open = 0;
  private turning: Turning | undefined;
  /** The spread focus moved to during a turn, to turn to once it lands. */
  private wanted: number | undefined;

  /**
   * @param book - The element that becomes the book: two pages wide. It must be in a document.
   * @param pages - The pages in reading order, two to a spread. They are moved onto the leaves.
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
    this.hinge = buildHinge(book, pages);
    this.corners = CORNERS.map((name) => {
      const corner = document.createElement("div");
      corner.className = "zpt-corner";
      corner.dataset["corner"] = name;
      // Over every leaf, turning ones too.
      corner.style.setProperty("--zpt-depth", String(leafCount(pages.length) * 2 + 1));
      corner.addEventListener("pointerdown", this.grab);
      return corner;
    });
    book.append(...this.corners);
    book.addEventListener("keydown", this.key);
    book.addEventListener("focusin", this.follow);
    this.settle();
  }

  /** The spread lying open, from 0. */
  get spread(): number {
    return this.open;
  }

  /** How many spreads the book has. */
  get spreads(): number {
    return spreadCount(this.pages.length);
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
    this.book.removeEventListener("keydown", this.key);
    this.book.removeEventListener("focusin", this.follow);
    for (const corner of this.corners) {
      corner.remove();
    }
    this.hinge.destroy();
    this.book.classList.remove("zpt-book");
    this.book.style.removeProperty("--zpt-corner-tint");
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
      const to = this.open + dirForCorner(corner.dataset["corner"] ?? "", 2);
      corner.toggleAttribute("data-turns", to >= 0 && to < this.spreads);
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
        detail: { spread: this.open, spreads: this.spreads },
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
      this.goTo(spreadOf(page));
    } else {
      this.wanted = spreadOf(page);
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
    const dir = dirForCorner(corner.dataset["corner"] ?? "", 2);
    const to = this.open + dir;
    if (to < 0 || to >= this.spreads) {
      return;
    }
    event.preventDefault();
    const box = this.book.getBoundingClientRect();
    const geometry: TurnGeometry = {
      isSpread: true,
      dir,
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
    };
    const at = (moved: PointerEvent) => dragProgress(geometry, moved.clientX, moved.clientY);
    this.begin(to, at(event));
    corner.setPointerCapture(event.pointerId);
    corner.toggleAttribute("data-held", true);
    const move = (moved: PointerEvent) => this.setProgress(at(moved));
    const end = () => {
      corner.removeEventListener("pointermove", move);
      corner.removeEventListener("pointerup", end);
      corner.removeEventListener("pointercancel", end);
      corner.toggleAttribute("data-held", false);
      this.play((this.turning?.progress ?? 0) > 0.5 ? 1 : 0);
    };
    corner.addEventListener("pointermove", move);
    corner.addEventListener("pointerup", end);
    corner.addEventListener("pointercancel", end);
  };
}
