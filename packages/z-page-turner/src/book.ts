/**
 * ─ A book being turned ─
 *
 * One element as a book, for as long as a page turner is attached to
 * it. It turns its pages by a call, the turning keys, or a corner
 * dragged: a drag turns the leaf as far as the pointer, and finishes
 * or falls back at upright. Two pages lie open where two of the least
 * page width fit the room the book is in, and one where they do not.
 * Focus that moves onto a page not lying open turns the book to it, so
 * Tab walks through every page; and focus left on a page turned away
 * from moves to the open one. Where the browser can draw live pages
 * into textures the leaf bends, as a mesh; elsewhere it turns flat, on
 * a hinge.
 */

import {
  dirForCorner,
  dragTurned,
  fallsOn,
  type DragPoint,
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
  pagesOpenAt,
  pagesToShow,
  spreadCount,
  spreadOf,
  type PageTurnerPagesPerView,
  type Turn,
} from "./leaves.js";
import { buildMesh, canDrawPages } from "./mesh.js";
import { isMotionReduced } from "./motion.js";
import type { PageTurnerOptions } from "./options.js";
import { adoptStyles } from "./styles.js";
import { EASES, turnDuration } from "./timing.js";
import { WHEEL_LEAST, WHEEL_REST, scrollsFurther } from "./wheel.js";
import type { BookView, PageTurnerView } from "./view.js";

/**
 * What `zpt-turn-start` and `zpt-turn-end` carry: the pages a turn leaves and the pages it goes
 * to, each counted from 0 and two or one, so the two say which way it went.
 */
export interface PageTurnerTurnDetail {
  /** The pages lying open when the turn began. */
  readonly from: readonly number[];
  /**
   * At the start, the pages the turn is headed for. At the end, the pages now lying open: the
   * same as `from` when a corner let go fell back.
   */
  readonly to: readonly number[];
  /** How many pages the book has. */
  readonly totalPages: number;
  /** How many pages lie open at once. */
  readonly pagesPerView: PageTurnerPagesPerView;
}

/**
 * What `zpt-layout` carries: the pages lying open, and how many lie open at once, now that the
 * book has gone between two pages and one.
 */
export interface PageTurnerLayoutDetail {
  /** The pages now lying open, from 0: two, or one. */
  readonly currentPage: readonly number[];
  /** How many pages the book has. */
  readonly totalPages: number;
  /** How many pages lie open at once. */
  readonly pagesPerView: PageTurnerPagesPerView;
}

declare global {
  interface HTMLElementEventMap {
    "zpt-turn-start": CustomEvent<PageTurnerTurnDetail>;
    "zpt-turn-end": CustomEvent<PageTurnerTurnDetail>;
    "zpt-layout": CustomEvent<PageTurnerLayoutDetail>;
  }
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

/** An element as a book whose pages turn, from when it is made until it is destroyed. */
export class Book {
  private options: PageTurnerOptions;
  private view: BookView;
  private readonly corners: readonly HTMLElement[];
  private readonly room = new ResizeObserver(() => this.fit());
  private shows: PageTurnerPagesPerView;
  private open = 0;
  private turning: Turning | undefined;
  /** The spread focus moved to during a turn, to turn to once it lands. */
  private wanted: number | undefined;
  /** The shape a bent leaf holds, and how far it has passed toward that shape's mirror, 0 to 1. */
  private lean: Lean = startLean(1);
  private mirror = 0;
  private lead: 1 | -1 = 1;
  private isPassing = false;
  /** The pages that take focus only because a turn moved it to them. */
  private readonly given = new Set<HTMLElement>();
  /** When the wheel last scrolled a page or turned the book, so one notch does one thing. */
  private wheeledAt = 0;

  /**
   * @param book - The element that becomes the book. It must be in a document, inside an element
   *   whose width is its own: that width is the room the book has.
   * @param pages - The pages in reading order. They are moved into the book's leaves.
   * @param openAt - The page the book opens at, from 0.
   */
  constructor(
    private readonly book: HTMLElement,
    private readonly pages: readonly HTMLElement[],
    options: PageTurnerOptions,
    openAt = 0
  ) {
    this.options = options;
    adoptStyles(book.getRootNode() as Document | ShadowRoot);
    book.classList.add("zpt-book");
    book.style.setProperty("--zpt-corner-tint", String(this.options.cornerTint));
    this.shows = this.fitting();
    this.open = spreadOf(Math.max(0, Math.min(openAt, pages.length - 1)), this.shows);
    this.view = this.build();
    this.corners = CORNERS.map((name) => {
      const corner = document.createElement("div");
      corner.className = "zpt-corner";
      corner.dataset["corner"] = name;
      corner.addEventListener("pointerdown", this.grab);
      return corner;
    });
    book.append(...this.corners);
    book.addEventListener("keydown", this.turnOnKeydown);
    book.addEventListener("focusin", this.follow);
    book.addEventListener("wheel", this.wheel, { passive: false });
    if (book.parentElement !== null) {
      this.room.observe(book.parentElement);
    }
    this.settle();
  }

  /** The pages lying open, from 0: two, or one. */
  get currentPage(): readonly number[] {
    return pagesOpenAt(this.open, this.pages.length, this.shows);
  }

  /** How many pages the book has. */
  get totalPages(): number {
    return this.pages.length;
  }

  /** How many spreads the book has. */
  private get spreads(): number {
    return spreadCount(this.pages.length, this.shows);
  }

  /** How many pages lie open at once. */
  get pagesPerView(): PageTurnerPagesPerView {
    return this.shows;
  }

  /** How the book is drawn. */
  get viewKind(): PageTurnerView {
    return this.view.kind;
  }

  /** Takes the options as they now are, while the book is in use. */
  configure(options: PageTurnerOptions): void {
    this.options = options;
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
      const from = this.open;
      this.tellTurn("zpt-turn-start", from, to);
      this.open = to;
      this.settle();
      this.tellTurn("zpt-turn-end", from, to);
      this.keepFocus();
      return;
    }
    this.begin(to, 0, 1);
    this.play(1);
  }

  /** Turns so many spreads forward, or back when fewer than none; past an end, to that end. */
  turn(by: number): void {
    this.goTo(this.open + by);
  }

  /** Turns to where a page lies open; a page past either end is the page at that end. */
  goToPage(page: number): void {
    const held = Math.max(0, Math.min(page, this.pages.length - 1));
    this.goTo(spreadOf(held, this.shows));
  }

  /** Takes the book apart: the pages go back into the book's element as they were given. */
  destroy(): void {
    this.abandon();
    this.room.disconnect();
    this.book.removeEventListener("keydown", this.turnOnKeydown);
    this.book.removeEventListener("focusin", this.follow);
    this.book.removeEventListener("wheel", this.wheel);
    for (const corner of this.corners) {
      corner.remove();
    }
    this.view.destroy();
    for (const page of this.given) {
      page.removeAttribute("tabindex");
    }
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
  private fitting(): PageTurnerPagesPerView {
    const parent = this.book.parentElement;
    const shows = parent === null ? 2 : pagesToShow(roomIn(parent), this.options.pageWidth.min);
    this.book.style.setProperty("--zpt-book-most", `${shows * this.options.pageWidth.max}px`);
    return shows;
  }

  /**
   * Moves focus to the open page when it has been left on a page no longer lying open, so keys
   * and Tab carry on from what shows.
   */
  private keepFocus(): void {
    const first = firstPageOf(this.open, this.shows);
    const open = this.pages.slice(first, first + this.shows);
    const held = this.pages.find((page) => page.matches(":focus-within"));
    const to = open[0];
    if (held === undefined || to === undefined || open.includes(held)) {
      return;
    }
    if (!to.hasAttribute("tabindex")) {
      to.tabIndex = -1;
      this.given.add(to);
    }
    to.focus({ preventScroll: true });
  }

  /** Builds the book again when the room comes to show one page for two, or two for one. */
  private fit(): void {
    // The page that stays open is the one with focus, when one of the open pages has it.
    const first = firstPageOf(this.open, this.shows);
    const held = this.pages.findIndex((candidate) => candidate.matches(":focus-within"));
    const page = held >= first && held < first + this.shows ? held : first;
    const shows = this.fitting();
    if (shows === this.shows) {
      return;
    }
    this.abandon();
    this.wanted = undefined;
    this.view.destroy();
    this.shows = shows;
    this.open = spreadOf(page, shows);
    this.view = this.build();
    // The corners stay the last of the book's children, after what the view built.
    this.book.append(...this.corners);
    this.settle();
    this.send<PageTurnerLayoutDetail>("zpt-layout", {
      currentPage: this.currentPage,
      totalPages: this.totalPages,
      pagesPerView: this.shows,
    });
  }

  /** Drops a turn under way where the book stands, and says it ended where it began. */
  private abandon(): void {
    const turning = this.turning;
    if (turning === undefined) {
      return;
    }
    this.turning = undefined;
    this.tellTurn("zpt-turn-end", turning.from, turning.from);
  }

  /** Starts a turn to a spread, a way through it, with one end of the leaf's free edge leading. */
  private begin(to: number, progress: number, lead: 1 | -1): void {
    const from = this.open;
    const dir = to > from ? 1 : -1;
    const leaves = leavesBetween(from, to);
    // Several leaves fan: each is eased by itself, a gap after the one before. One leaf's turn
    // is eased as a whole, so a leaf let go mid-drag carries on from where it is.
    const fan =
      leaves.length > 1
        ? { gap: this.options.turnAnimation.fanGap, ease: EASES[this.options.turnAnimation.ease] }
        : {};
    this.turning = { from, to, leaves, dir, progress, ...fan };
    this.lean = startLean(dir);
    this.mirror = this.lean.isMirrored ? 1 : 0;
    this.lead = lead;
    this.settle();
    this.tellTurn("zpt-turn-start", from, to);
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
    const duration =
      turnDuration(Math.abs(target - start), this.options.turnAnimation.duration) * length;
    const ease =
      this.turning?.ease === undefined ? EASES[this.options.turnAnimation.ease] : (t: number) => t;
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
      this.open = landed;
      this.settle();
      this.tellTurn("zpt-turn-end", turning.from, landed);
      const wanted = this.wanted;
      this.wanted = undefined;
      if (wanted === undefined) {
        this.keepFocus();
      } else {
        // Focus moved on during the turn: the book goes where it went.
        this.goTo(wanted);
      }
    };
    requestAnimationFrame(tick);
  }

  /** Sends an event from the book, out through any shadow root it is in. */
  private send<Detail>(name: string, detail: Detail): void {
    this.book.dispatchEvent(
      new CustomEvent<Detail>(name, { detail, bubbles: true, composed: true })
    );
  }

  /** Says a turn has started or ended, with the pages at the spreads it goes between. */
  private tellTurn(name: "zpt-turn-start" | "zpt-turn-end", from: number, to: number): void {
    this.send<PageTurnerTurnDetail>(name, {
      from: pagesOpenAt(from, this.pages.length, this.shows),
      to: pagesOpenAt(to, this.pages.length, this.shows),
      totalPages: this.totalPages,
      pagesPerView: this.shows,
    });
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
   * The wheel, where the option has it turn the book. A page that scrolls inside itself takes the
   * wheel until it is at its end; then, a notch later, the book turns.
   */
  private readonly wheel = (event: WheelEvent): void => {
    if (!this.options.wheel || Math.abs(event.deltaY) < WHEEL_LEAST) {
      return;
    }
    const now = performance.now();
    if (scrollsFurther(event, this.book)) {
      this.wheeledAt = now;
      return;
    }
    event.preventDefault();
    if (now - this.wheeledAt < WHEEL_REST) {
      return;
    }
    this.wheeledAt = now;
    this.turn(event.deltaY > 0 ? 1 : -1);
  };

  /** Turns the book for a turning key; one meant for a control, or already taken, is left alone. */
  readonly turnOnKeydown = (event: KeyboardEvent): void => {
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
      dragTurned(geometry, moved.clientX, moved.clientY, this.options.turnAnimation.shape);
    // The end of the free edge that is held leads: the bottom on two pages, the right on one.
    const lead = (this.shows === 2 ? name.startsWith("b") : name.endsWith("r")) ? 1 : -1;
    const first = turnedAt(event);
    this.begin(to, dir > 0 ? first : 1 - first, lead);
    const points: DragPoint[] = [{ x: event.clientX, y: event.clientY, t: event.timeStamp }];
    corner.setPointerCapture(event.pointerId);
    corner.toggleAttribute("data-held", true);
    const move = (moved: PointerEvent) => {
      points.push({ x: moved.clientX, y: moved.clientY, t: moved.timeStamp });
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
      this.play(fallsOn(geometry, points, this.options.flickSpeed) ? 1 : 0);
    };
    corner.addEventListener("pointermove", move);
    corner.addEventListener("pointerup", end);
    corner.addEventListener("pointercancel", end);
  };
}
