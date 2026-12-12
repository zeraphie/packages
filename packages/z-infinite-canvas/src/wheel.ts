/**
 * ─ What a scroll asks for ─
 *
 * A wheel, or two fingers on a trackpad, can mean several things over a
 * canvas: zoom about the pointer, pan, or nothing at all, the scroll
 * being the page's. Which is an option. A trackpad's pinch arrives as a
 * scroll with Ctrl held, so the modes that zoom with Ctrl also zoom by
 * pinch. Everything here reads a scroll's numbers and says what it
 * means; nothing listens.
 */

import type { ViewSize } from "./geometry.js";

/** The parts of a wheel event a scroll is read from. */
export interface WheelInput {
  readonly deltaX: number;
  readonly deltaY: number;
  /** 0 when the deltas are pixels, 1 for lines, 2 for pages. */
  readonly deltaMode: number;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

/**
 * What a scroll does: nothing; zoom about the pointer; zoom only with Ctrl or the command key
 * held, and nothing without; or zoom with one held and pan without.
 */
export type WheelMode = "none" | "zoom" | "zoom-with-ctrl" | "zoom-with-ctrl-else-pan";

/** How a scroll is read. Everything left out takes the value that does least. */
export interface WheelOptions {
  /**
   * What a scroll does.
   *
   * @default "none"
   */
  readonly mode?: WheelMode;
  /**
   * How many pixels of scroll double the zoom, or halve it the other way: fewer zooms faster.
   *
   * @default 100
   */
  readonly doublingPx?: number;
  /**
   * The most one scroll event counts toward a zoom, in pixels, so a mouse's notch is a step
   * rather than a doubling.
   *
   * @default Infinity
   */
  readonly eventMostPx?: number;
  /**
   * How many pixels a line of scroll counts as, for a wheel that reports lines.
   *
   * @default 16
   */
  readonly linePx?: number;
}

/** What a scroll asks of a camera: a zoom about the pointer, a pan, or nothing. */
export type WheelIntent =
  | { readonly kind: "zoom"; readonly factor: number }
  | { readonly kind: "pan"; readonly dx: number; readonly dy: number }
  | { readonly kind: "none" };

// WheelEvent's deltaMode values.
const DELTA_LINE = 1;
const DELTA_PAGE = 2;

/**
 * A scroll's delta in pixels, whatever it was reported in.
 *
 * @param pageSize - The view's size along the delta's axis, which is what a page of scroll counts as.
 * @param linePx - What a line counts as; 16 when left out.
 */
export function wheelDeltaToPixels(
  delta: number,
  deltaMode: number,
  pageSize: number,
  linePx = 16
): number {
  if (deltaMode === DELTA_LINE) {
    return delta * linePx;
  }
  return deltaMode === DELTA_PAGE ? delta * pageSize : delta;
}

/**
 * The zoom a scroll of so many pixels asks for: scrolling up, or pinching out, zooms in.
 *
 * @param pixels - The scroll's vertical delta, in pixels.
 */
export function wheelZoomFactor(pixels: number, options: WheelOptions = {}): number {
  const { doublingPx = 100, eventMostPx = Number.POSITIVE_INFINITY } = options;
  const counted = Math.max(-eventMostPx, Math.min(eventMostPx, pixels));
  return 2 ** (-counted / doublingPx);
}

/**
 * What a scroll asks of a camera, by the mode. Where it pans, Shift turns a wheel's one axis
 * sideways, for a browser that does not do that itself.
 *
 * @param view - The view scrolled over, for a wheel that reports pages.
 */
export function wheelIntent(
  input: WheelInput,
  view: ViewSize,
  options: WheelOptions = {}
): WheelIntent {
  const mode = options.mode ?? "none";
  if (mode === "none") {
    return { kind: "none" };
  }
  const dy = wheelDeltaToPixels(input.deltaY, input.deltaMode, view.height, options.linePx);
  if (mode === "zoom" || input.ctrlKey || input.metaKey) {
    return { kind: "zoom", factor: wheelZoomFactor(dy, options) };
  }
  if (mode === "zoom-with-ctrl") {
    return { kind: "none" };
  }
  const dx = wheelDeltaToPixels(input.deltaX, input.deltaMode, view.width, options.linePx);
  if (input.shiftKey && dx === 0) {
    return { kind: "pan", dx: -dy, dy: 0 };
  }
  return { kind: "pan", dx: -dx, dy: -dy };
}
