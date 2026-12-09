/**
 * ─ The config ─
 *
 * What a user gives a page turner, without a browser: which children
 * are pages, where the book opens, and any options apart from the
 * usual. A group, such as how a leaf turns, takes only what is named
 * and keeps the rest.
 */

import {
  DEFAULT_OPTIONS,
  type PageTurnerOptions,
  type PageTurnerPageWidth,
  type PageTurnerTurnAnimation,
} from "./options.js";

/** What a page turner is made with: which of the book's children are its pages, and any options. */
export interface PageTurnerConfig {
  /** A selector for the pages among the book's own children; every child when it is left out. */
  readonly pages?: string;
  /**
   * The page the book opens at, from 0; the first when it is left out. It is read once, each time
   * a book is attached: set afterwards, it waits for the next `attach` and turns nothing. To move
   * an attached book, use `turn`.
   *
   * @default 0
   */
  readonly openAt?: number;
  /** How a leaf turns: any of its shape, time, ease, bend, twist, shade, shadow and fan gap. */
  readonly turnAnimation?: Partial<PageTurnerTurnAnimation>;
  /** How wide a page may be: its `min`, its `max`, or both. */
  readonly pageWidth?: Partial<PageTurnerPageWidth>;
  /**
   * How far a drag goes, 0 to 1 of the turn, before coming back turns the leaf over.
   *
   * @default 0.5
   */
  readonly turnOverPast?: number;
  /**
   * How fast a leaf let go must be going the turn's way to fall on short of halfway, in pixels per
   * millisecond.
   *
   * @default 0.4
   */
  readonly flickSpeed?: number;
  /**
   * How strong the tint is over a corner that turns, 0 to 1.
   *
   * @default 0.35
   */
  readonly cornerTint?: number;
  /**
   * Whether the wheel turns the book, after scrolling a page that scrolls inside itself.
   *
   * @default false
   */
  readonly wheel?: boolean;
}

/**
 * What `set` takes for a key of the config: its value, or for a group any of its values. `null`
 * puts back the usual, for the key or for one value of a group.
 */
export type PageTurnerSetting<Key extends keyof PageTurnerConfig> =
  NonNullable<PageTurnerConfig[Key]> extends object
    ? | {
          readonly [Name in keyof NonNullable<PageTurnerConfig[Key]>]?:
            | NonNullable<PageTurnerConfig[Key]>[Name]
            | null;
        }
      | null
    : NonNullable<PageTurnerConfig[Key]> | null;

/**
 * A config with one thing in it set. A group takes only what is named and keeps the rest it
 * held; `null` puts back the usual, for the key or for one value of a group.
 */
export function configWith<Key extends keyof PageTurnerConfig>(
  config: PageTurnerConfig,
  key: Key,
  value: PageTurnerSetting<Key>
): PageTurnerConfig {
  const { [key]: held, ...rest } = config;
  if (value === null) {
    return rest;
  }
  if (typeof value !== "object") {
    return { ...rest, [key]: value };
  }
  const group: Record<string, unknown> = { ...(held as object | undefined) };
  for (const [name, part] of Object.entries(value)) {
    if (part === null) {
      delete group[name];
    } else if (part !== undefined) {
      group[name] = part;
    }
  }
  return Object.keys(group).length === 0 ? rest : { ...rest, [key]: group };
}

/** The options a config comes to: the usual ones, with what the config holds over them. */
export function optionsOf(config: PageTurnerConfig): PageTurnerOptions {
  const { pages: _pages, openAt: _openAt, turnAnimation, pageWidth, ...rest } = config;
  return {
    ...DEFAULT_OPTIONS,
    ...rest,
    turnAnimation: { ...DEFAULT_OPTIONS.turnAnimation, ...turnAnimation },
    pageWidth: { ...DEFAULT_OPTIONS.pageWidth, ...pageWidth },
  };
}
