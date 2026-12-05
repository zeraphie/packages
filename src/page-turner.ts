/**
 * ─ The page turner ─
 *
 * The piece's face. A page turner is made with its config, attached to
 * the element that is to be the book, and detached when the book is
 * done with. The book's own children are its pages, in reading order.
 */

import { Book } from "./book.js";
import type { PageTurnerPagesPerView } from "./leaves.js";
import { canDrawPages } from "./mesh.js";
import { isMotionReduced } from "./motion.js";
import { DEFAULT_OPTIONS, type PageTurnerOptions } from "./options.js";
import type { PageTurnerView } from "./view.js";

/** What a page turner is made with: which of the book's children are its pages, and any options. */
export interface PageTurnerConfig extends Partial<PageTurnerOptions> {
  /** A selector for the pages among the book's own children; every child when it is left out. */
  readonly pages?: string;
  /**
   * The page the book opens at, from 0; the first when it is left out. It is read once, each time
   * a book is attached: set afterwards, it waits for the next `attach` and turns nothing. To move
   * an attached book, use `turn`.
   */
  readonly openAt?: number;
}

/** Where a turn goes: on or back by turns, or to either end of the book. */
export type PageTurnerTurnTo = "next" | "previous" | "first" | "last";

/**
 * Turns the pages of a book like paper, each leaf the pages themselves.
 *
 * The book sends `zpt-turn-start` when a leaf begins to turn and `zpt-turn-end` when it comes to
 * rest, each with a `PageTurnerTurnDetail`: the pages left and the pages turned to. A corner let
 * go that falls back ends on the pages it began on. When the book goes between two pages open
 * and one it sends `zpt-layout`, with a `PageTurnerLayoutDetail`.
 *
 * @example
 * const turner = new PageTurner({ pages: ".page", shape: "peel" });
 * turner.attach(document.querySelector("#book"));
 * turner.turn("next");
 * turner.set("duration", 600);
 */
export class PageTurner {
  /**
   * The options a page turner starts with, before any are set.
   *
   * @example
   * PageTurner.defaults.duration; // 760
   */
  static readonly defaults: PageTurnerOptions = DEFAULT_OPTIONS;

  /**
   * Whether this browser can bend a leaf: draw live elements into WebGL textures. Where it
   * cannot, a book turns on flat leaves, and `shape`, `bend`, `twist` and `shadow` change nothing.
   *
   * @example
   * if (PageTurner.canDrawPages()) {
   *   showTheShapeSetting();
   * }
   */
  static canDrawPages(): boolean {
    return canDrawPages();
  }

  /**
   * Whether this browser asks for less motion. Where it does, a book changes pages with no turn.
   *
   * @example
   * if (!PageTurner.isMotionReduced()) {
   *   openWithASwing();
   * }
   */
  static isMotionReduced(): boolean {
    return isMotionReduced();
  }

  /** What has been set apart from the usual, by its name in the config. */
  private readonly chosen = new Map<keyof PageTurnerConfig, unknown>();
  private element: HTMLElement | undefined;
  private book: Book | undefined;

  /**
   * @param config - Which children are pages, and any options to set apart from the usual.
   * @example
   * const turner = new PageTurner({ pages: ".page", duration: 600 });
   */
  constructor(config: PageTurnerConfig = {}) {
    for (const [key, value] of Object.entries(config)) {
      if (value !== undefined) {
        this.chosen.set(key as keyof PageTurnerConfig, value);
      }
    }
  }

  /** The options as they stand: the usual ones, with what has been set over them. */
  private get options(): PageTurnerOptions {
    const {
      pages: _pages,
      openAt: _openAt,
      ...chosen
    } = Object.fromEntries(this.chosen) as PageTurnerConfig;
    return { ...DEFAULT_OPTIONS, ...chosen };
  }

  /**
   * Makes an element the book, and its children the pages, in the order they are in. A page
   * turner already attached lets go of its book first.
   *
   * @param book - The element to be the book. It must be in a document, inside an element whose
   *   width is its own: that width is the room the book has.
   * @example
   * turner.attach(document.querySelector("#book"));
   */
  attach(book: HTMLElement): void {
    this.detach();
    const selector = this.chosen.get("pages") as string | undefined;
    const pages = [...book.children].filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && (selector === undefined || child.matches(selector))
    );
    this.element = book;
    this.book = new Book(
      book,
      pages,
      this.options,
      this.chosen.get("openAt") as number | undefined
    );
  }

  /**
   * Lets go of the book: its pages are its children again, as they were. With no book attached
   * it does nothing.
   */
  detach(): void {
    this.book?.destroy();
    this.book = undefined;
    this.element = undefined;
  }

  /**
   * The pages lying open, counted from 0: two, or one where one page lies open or the book ends
   * on an odd page. Text for a reader adds 1.
   *
   * @throws With no book attached.
   * @example
   * turner.currentPage; // [4, 5]
   * turner.currentPage.map((page) => page + 1).join("-"); // "5-6"
   */
  get currentPage(): readonly number[] {
    return this.attached("say its current page").currentPage;
  }

  /**
   * How many pages the book has.
   *
   * @throws With no book attached.
   * @example
   * turner.totalPages; // 8
   */
  get totalPages(): number {
    return this.attached("say its total pages").totalPages;
  }

  /**
   * How many pages lie open at once: 2, or 1 where two of the least page width do not fit.
   *
   * @throws With no book attached.
   * @example
   * turner.pagesPerView; // 2
   */
  get pagesPerView(): PageTurnerPagesPerView {
    return this.attached("say its pages per view").pagesPerView;
  }

  /**
   * How this book is drawn: `"mesh"` where the browser bends a leaf, else `"hinge"`. It is what
   * this book got, where `PageTurner.canDrawPages()` is what the browser can do.
   *
   * @throws With no book attached.
   * @example
   * turner.view; // "mesh"
   */
  get view(): PageTurnerView {
    return this.attached("say its view").viewKind;
  }

  /**
   * Turns the book. Past either end it turns to the end, and a turn past several leaves fans
   * them. Nothing happens during a turn.
   *
   * @param to - Where to turn: `"next"` or `"previous"` by so many turns, `"first"` or `"last"`
   *   to either end, or a page by its number, from 0, to where that page lies open.
   * @param count - How many turns `"next"` or `"previous"` makes; 1 when left out.
   * @throws When `to` is neither a number nor one of the four it knows, and with no book
   *   attached.
   * @example
   * turner.turn("next");
   * turner.turn("previous", 2);
   * turner.turn("last");
   * turner.turn(4);
   */
  turn(to: PageTurnerTurnTo | number, count = 1): void {
    if (typeof to === "number") {
      this.attached("turn").goToPage(to);
      return;
    }
    const by = { next: count, previous: -count, first: -Infinity, last: Infinity }[to];
    if (by === undefined) {
      throw new Error(
        `The page turner cannot turn to "${String(to)}". ` +
          "It turns to: next, previous, first, last, or a page by its number."
      );
    }
    this.attached("turn").turn(by);
  }

  /**
   * Sets one thing in the config, attached or not. Setting `pages` on an attached book attaches
   * it again, since its pages have changed. `openAt` is only read when a book is attached, so
   * setting it on an attached book changes nothing until the next `attach`.
   *
   * @param key - The option's name, or `"pages"`.
   * @param value - What to set it to.
   * @example
   * turner.set("shape", "peel");
   * turner.set("pages", ".page");
   */
  set<Key extends keyof PageTurnerConfig>(
    key: Key,
    value: NonNullable<PageTurnerConfig[Key]>
  ): void {
    this.chosen.set(key, value);
    this.apply(key);
  }

  /**
   * Unsets one thing in the config, so it goes back to the usual: an option to the value it
   * starts with, and `pages` to every child of the book.
   *
   * @param key - The option's name, or `"pages"`.
   * @example
   * turner.unset("shape");
   */
  unset(key: keyof PageTurnerConfig): void {
    this.chosen.delete(key);
    this.apply(key);
  }

  /**
   * Turns the book for a turning key: the arrows, Page Up and Down, Space, Home and End. A key
   * meant for a control, or one already taken, is left alone. The book hears its own keys; pass
   * this the keys pressed elsewhere, such as on the page around it. With no book attached it
   * does nothing.
   *
   * @param event - The `keydown` to act on.
   * @example
   * document.addEventListener("keydown", turner.turnOnKeydown);
   */
  readonly turnOnKeydown = (event: KeyboardEvent): void => {
    this.book?.turnOnKeydown(event);
  };

  /** The book attached, for what cannot be done or said without one. */
  private attached(to: string): Book {
    if (this.book === undefined) {
      throw new Error(
        `The page turner has no book, so it cannot ${to}. ` +
          "Attach one first: turner.attach(book)."
      );
    }
    return this.book;
  }

  /** Brings an attached book in line with a change to the config. */
  private apply(key: keyof PageTurnerConfig): void {
    if (key === "pages" && this.element !== undefined) {
      this.attach(this.element);
    } else {
      this.book?.configure(this.options);
    }
  }
}
