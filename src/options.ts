/** How a turn moves through its time: slow at both ends, or fast first and slowing. */
export type PageTurnerEase = "in-out" | "out";

/**
 * How a leaf bends where the browser can bend one: an arc, the whole leaf swinging on its hinge as
 * one bow, or a peel, the leaf rolling back over a crease from the corner held.
 */
export type PageTurnerShape = "arc" | "peel";

/** What a user of the page turner sets. */
export interface PageTurnerOptions {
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
  /** How far a drag goes, 0 to 1 of the turn, before coming back turns the leaf over. */
  readonly turnOverPast: number;
  /** How strong the tint is over a corner that turns, 0 to 1. */
  readonly cornerTint: number;
  /** How dark the leaf gets where it turns from the light, 0 to 1. */
  readonly shade: number;
  /** How dark the leaf's shadow is on the pages under it, 0 to 1. */
  readonly shadow: number;
  /** How long after one leaf the next lifts in a turn of several, as a share of a leaf's turn. */
  readonly fanGap: number;
  /**
   * Whether the wheel turns the book. Over a page that scrolls inside itself the wheel scrolls it,
   * and turns the book once it is at its end.
   */
  readonly wheel: boolean;
  /** The narrowest a page may be, in pixels: two pages lie open only where two of these fit. */
  readonly leastPageWidth: number;
  /** The widest a page may be, in pixels: the book stops widening there. */
  readonly mostPageWidth: number;
}

/** The options a page turner starts with. */
export const DEFAULT_OPTIONS: PageTurnerOptions = {
  shape: "arc",
  duration: 760,
  ease: "in-out",
  bend: 0.9,
  twist: 0.24,
  turnOverPast: 0.5,
  cornerTint: 0.35,
  shade: 0.45,
  shadow: 0.4,
  fanGap: 0.2,
  wheel: false,
  // The journal on izelya.me: its narrowest page of a spread, and its widest.
  leastPageWidth: 360,
  mostPageWidth: 500,
};
