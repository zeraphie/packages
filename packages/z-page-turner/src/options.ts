/** How a turn moves through its time: slow at both ends, or fast first and slowing. */
export type PageTurnerEase = "in-out" | "out";

/**
 * How a leaf bends where the browser can bend one: an arc, the whole leaf swinging on its hinge as
 * one bow, or a peel, the leaf rolling back over a crease from the corner held.
 */
export type PageTurnerShape = "arc" | "peel";

/** How a leaf turns: its shape, its time, and how it is bent and lit on the way. */
export interface PageTurnerTurnAnimation {
  /** How a leaf bends where the browser can bend one. */
  readonly shape: PageTurnerShape;
  /** How long a whole turn takes, in milliseconds. */
  readonly duration: number;
  /** How a turn moves through its time. */
  readonly ease: PageTurnerEase;
  /** How far the leaf bows as it turns, in radians at its most; 0 is flat. */
  readonly bend: number;
  /** How far the dragged corner leads the rest of the leaf; 0 is none. */
  readonly twist: number;
  /** How dark the leaf gets where it turns from the light, 0 to 1. */
  readonly shade: number;
  /** How dark the leaf's shadow is on the pages under it, 0 to 1. */
  readonly shadow: number;
  /** How long after one leaf the next lifts in a turn of several, as a share of a leaf's turn. */
  readonly fanGap: number;
}

/** How wide a page may be, in pixels. */
export interface PageTurnerPageWidth {
  /** The narrowest a page may be: two pages lie open only where two of these fit. */
  readonly min: number;
  /** The widest a page may be: the book stops widening there. */
  readonly max: number;
}

/** What a user of the page turner sets. */
export interface PageTurnerOptions {
  /** How a leaf turns. */
  readonly turnAnimation: PageTurnerTurnAnimation;
  /** How wide a page may be. */
  readonly pageWidth: PageTurnerPageWidth;
  /** How far a drag goes, 0 to 1 of the turn, before coming back turns the leaf over. */
  readonly turnOverPast: number;
  /** How fast a leaf let go must be going the turn's way to fall on short of halfway, in pixels per millisecond. */
  readonly flickSpeed: number;
  /** How strong the tint is over a corner that turns, 0 to 1. */
  readonly cornerTint: number;
  /**
   * Whether the wheel turns the book. Over a page that scrolls inside itself the wheel scrolls it,
   * and turns the book once it is at its end.
   */
  readonly wheel: boolean;
}

/** The options a page turner starts with. */
export const DEFAULT_OPTIONS: PageTurnerOptions = {
  turnAnimation: {
    shape: "arc",
    duration: 760,
    ease: "in-out",
    bend: 0.9,
    twist: 0.24,
    shade: 0.45,
    shadow: 0.4,
    fanGap: 0.2,
  },
  // The journal on izelya.me: its narrowest page of a spread, and its widest.
  pageWidth: { min: 360, max: 500 },
  turnOverPast: 0.5,
  flickSpeed: 0.4,
  cornerTint: 0.35,
  wheel: false,
};
