/**
 * ─ The page turner ─
 *
 * A book whose pages turn like paper. It is given an element to be the
 * book and the pages in reading order, and turns them by a call, the
 * turning keys, or a corner dragged: a drag turns the leaf as far as
 * the pointer, and finishes or falls back at upright. Two pages lie
 * open where two of the least page width fit the room the book is in,
 * and one where they do not. Focus that moves onto a page not lying
 * open turns the book to it, so Tab walks through every page. Where
 * the browser can draw live pages into textures the leaf bends, as a
 * mesh; elsewhere it turns flat, on a hinge.
 */

import {
  dirForCorner,
  dragTurned,
  leanAt,
  startLean,
  type Lean,
  type TurnGeometry,
} from "./drag.js";
import { buildHinge } from "./hinge.js";
import { isForControl, keyIntent } from "./keys.js";
import {
  OVER_THE_TOP,
  fannedLength,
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
import { buildMesh, canDrawPages } from "./mesh.js";
import { isMotionReduced } from "./motion.js";
import { DEFAULT_OPTIONS, type PageTurnerOptions } from "./options.js";
import { adoptStyles } from "./styles.js";
import { EASES, turnDuration } from "./timing.js";
import type { BookView } from "./view.js";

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

/** How long a bent leaf takes to pass from one shape to its mirror, in milliseconds. */
const SHAPE_TIME = 260;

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
  private options: PageTurnerOptions;
  private view: BookView;
  private readonly corners: readonly HTMLElement[];
  private readonly room = new ResizeObserver(() => this.fit());
  private shows: PerView;
  private open = 0;
  private turning: Turning | undefined;
  /** The spread focus moved to during a turn, to turn to once it lands. */
  private wanted: number | undefined;
  /** The shape a bent leaf holds, and how far it has passed toward that shape's mirror, 0 to 1. */
  private lean: Lean = startLean(1);
  private mirror = 0;
  private lead: 1 | -1 = 1;
  private isPassing = false;

  /**
   * @param book - The element that becomes the book. It must be in a document, inside an element
   *   whose width is its own: that width is the room the book has.
   * @param pages - The pages in reading order. They are moved into the book's leaves.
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
    this.view = this.build();
    this.corners = CORNERS.map((name) => {
      const corner = document.createElement("div");
      corner.className = "zpt-corner";
      corner.dataset["corner"] = name;
      corner.addEventListener("pointerdown", this.grab);
      return corner;
    });
    book.append(...this.corners);
    book.addEventListener("keydown", this.handleKey);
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

  /** Sets options while the book is in use; the ones not named stay as they are. */
  configure(options: Partial<PageTurnerOptions>): void {
    this.options = { ...this.options, ...options };
    this.book.style.setProperty("--zpt-corner-tint", String(this.options.cornerTint));
    this.fit();
    this.pose();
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
    this.begin(to, 0, 1);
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
    this.book.removeEventListener("keydown", this.handleKey);
    this.book.removeEventListener("focusin", this.follow);
    for (const corner of this.corners) {
      corner.remove();
    }
    this.view.destroy();
    this.book.classList.remove("zpt-book");
    this.book.style.removeProperty("--zpt-corner-tint");
    this.book.style.removeProperty("--zpt-book-most");
  }

  /** Builds what draws the book: the mesh where the browser can, and the hinge where it cannot. */
  private build(): BookView {
    if (canDrawPages()) {
      try {
        return buildMesh(this.book, this.pages, this.shows);
      } catch {
        // No WebGL after all: the book turns on the hinge.
      }
    }
    return buildHinge(this.book, this.pages, this.shows);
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
    this.view.destroy();
    this.shows = shows;
    this.open = spreadOf(page, shows);
    this.view = this.build();
    // The corners stay the last of the book's children, after what the view built.
    this.book.append(...this.corners);
    this.settle();
    this.tell();
  }

  /** Starts a turn to a spread, a way through it, with one end of the leaf's free edge leading. */
  private begin(to: number, progress: number, lead: 1 | -1): void {
    const from = this.open;
    const dir = to > from ? 1 : -1;
    const leaves = leavesBetween(from, to);
    // Several leaves fan: each is eased by itself, a gap after the one before. One leaf's turn
    // is eased as a whole, so a leaf let go mid-drag carries on from where it is.
    const fan =
      leaves.length > 1 ? { gap: this.options.fanGap, ease: EASES[this.options.ease] } : {};
    this.turning = { from, to, leaves, dir, progress, ...fan };
    this.lean = startLean(dir);
    this.mirror = this.lean.isMirrored ? 1 : 0;
    this.lead = lead;
    this.settle();
  }

  /** Draws the book as it stands. */
  private pose(): void {
    this.view.pose({
      spread: this.open,
      turn: this.turning,
      // Eased, so the pass between the shapes starts and ends gently.
      mirror: this.mirror * this.mirror * (3 - 2 * this.mirror),
      lead: this.lead,
      options: this.options,
    });
  }

  /** Lays the book out as it now stands: its leaves, and which corners turn. */
  private settle(): void {
    this.pose();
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
      this.pose();
    }
  }

  /** Passes a bent leaf toward the shape its lean asks for, a frame at a time, while a turn lasts. */
  private pass(): void {
    if (this.isPassing) {
      return;
    }
    this.isPassing = true;
    let before = performance.now();
    const tick = (now: number) => {
      const to = this.lean.isMirrored ? 1 : 0;
      if (this.turning === undefined || this.mirror === to) {
        this.isPassing = false;
        return;
      }
      const step = (now - before) / SHAPE_TIME;
      before = now;
      this.mirror = Math.max(0, Math.min(1, this.mirror + Math.sign(to - this.mirror) * step));
      this.pose();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** Plays the turn under way to its end or back to its start, then lets the book rest there. */
  private play(target: 0 | 1): void {
    const start = this.turning?.progress ?? 0;
    const length = fannedLength(this.turning?.leaves.length ?? 1, this.turning?.gap ?? 0);
    const duration = turnDuration(Math.abs(target - start), this.options.duration) * length;
    const ease = this.turning?.ease === undefined ? EASES[this.options.ease] : (t: number) => t;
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

  /**
   * Turns the book for a turning key: the arrows, Page Up and Down, Space, Home and End. A key
   * meant for a control, or one already taken, is left alone. The book hears its own keys; call
   * this for keys pressed elsewhere, such as on the page around it.
   */
  readonly handleKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || isForControl(event)) {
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
    const name = corner.dataset["corner"] ?? "";
    const dir = dirForCorner(name, this.shows);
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
    const turnedAt = (moved: PointerEvent) =>
      dragTurned(geometry, moved.clientX, moved.clientY, this.options.shape);
    // The end of the free edge that is held leads: the bottom on two pages, the right on one.
    const lead = (this.shows === 2 ? name.startsWith("b") : name.endsWith("r")) ? 1 : -1;
    const first = turnedAt(event);
    this.begin(to, dir > 0 ? first : 1 - first, lead);
    corner.setPointerCapture(event.pointerId);
    corner.toggleAttribute("data-held", true);
    const move = (moved: PointerEvent) => {
      const turned = turnedAt(moved);
      // How far through its bend the leaf is: on one page the bend ends over the top.
      const bent = this.shows === 2 ? turned : Math.min(1, turned / OVER_THE_TOP);
      this.lean = leanAt(this.lean, bent, this.options.turnOverPast);
      this.pass();
      this.setProgress(dir > 0 ? turned : 1 - turned);
    };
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
