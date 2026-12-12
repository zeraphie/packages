/**
 * ─ Gliding ─
 *
 * A flat camera's move from one view to another over a time. The world
 * point at the middle of the view travels in a straight line, its zoom
 * interpolated one of two ways. Geometric, it covers the line evenly
 * and the zoom changes by ratio, so a glide that halves the zoom is the
 * reverse of one that doubles it. Linear, the offset and the zoom each
 * move evenly as numbers, as a CSS transition moves a transform. Where
 * a glide is at a moment is pure; the runner paces it with frames it is handed, and stops the moment
 * anything else moves the camera, so a person's own drag always wins.
 */

import { screenToWorld, type CameraState } from "./camera-math.js";
import { centredOn } from "./fit.js";
import type { ViewSize } from "./geometry.js";

/**
 * How a glide moves through its time: slow at both ends, a cubic ease in and out; fast first
 * and slowing, a cubic ease out; the exponential ease out, which covers most of the way at once
 * and settles; or a function of the caller's own, which is handed how much of the time has gone, from 0 to 1, and says how far along the glide is, from 0
 * at its start to 1 at its end.
 *
 * @example
 * // A glide that overshoots a little and comes back.
 * const ease: Ease = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
 */
export type Ease = "in-out-cubic" | "out-cubic" | "out-expo" | ((t: number) => number);

/**
 * How a glide's zoom is interpolated when it changes on the way. Either way the middle of the
 * view travels the same straight line. Geometric, it covers that line and changes its zoom at one
 * even rate, the zoom by ratio. Linear, its offset and zoom are each moved evenly as numbers,
 * which a CSS transition of a transform does: zooming in it rushes most of the way early and creeps
 * the rest, and zooming out the reverse.
 */
export type GlideInterpolation = "geometric" | "linear";

/** How a camera glides to a view. Everything left out takes the value that does least. */
export interface GlideOptions {
  /**
   * How long the glide takes, in milliseconds; at 0 the camera is there at once.
   *
   * @default 0
   */
  readonly ms?: number;
  /**
   * How it moves through that time.
   *
   * @default "in-out-cubic"
   */
  readonly ease?: Ease;
  /**
   * How its zoom is interpolated when it changes on the way.
   *
   * @default "geometric"
   */
  readonly interpolation?: GlideInterpolation;
}

/** A camera a glide can move: it says where it is, and takes where to be. */
export interface Glidable {
  readonly current: CameraState;
  set(state: CameraState): void;
}

/** What runs a callback at the next frame, with the time in milliseconds: a browser's `requestAnimationFrame`. */
export type Frame = (callback: (time: number) => void) => unknown;

/**
 * How far along a glide is, from 0 to 1, once its ease has shaped its time.
 *
 * @param t - How much of its time has gone, from 0 to 1; anything outside is held to the nearer end.
 */
export function eased(t: number, ease: Ease = "in-out-cubic"): number {
  const x = Math.min(1, Math.max(0, t));
  if (typeof ease === "function") {
    return ease(x);
  }
  if (ease === "out-cubic") {
    return 1 - (1 - x) ** 3;
  }
  if (ease === "out-expo") {
    // The standard exponential ease out: it has a thousandth left to go at its end, which is closed.
    return x === 1 ? 1 : 1 - 2 ** (-10 * x);
  }
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
}

/**
 * The camera part of the way from one view to another, by an interpolation: geometric, the world point at the
 * view's middle a share of the way along a straight line and the zoom the same share of the way
 * by ratio; linear, each of its numbers a share of the way.
 *
 * @param share - How far along: 0 at `from`, 1 at `to`. An ease of the caller's own may go past either, and the camera goes past with it.
 * @param interpolation - How the zoom is interpolated; geometric when left out.
 */
export function between(
  from: CameraState,
  to: CameraState,
  view: ViewSize,
  share: number,
  interpolation: GlideInterpolation = "geometric"
): CameraState {
  if (share === 0) {
    return from;
  }
  if (share === 1) {
    return to;
  }
  if (interpolation === "linear") {
    return {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
      zoom: from.zoom + (to.zoom - from.zoom) * share,
    };
  }
  const middle = { x: view.width / 2, y: view.height / 2 };
  const start = screenToWorld(from, middle);
  const end = screenToWorld(to, middle);
  const zoom = from.zoom * (to.zoom / from.zoom) ** share;
  const centre = {
    x: start.x + (end.x - start.x) * share,
    y: start.y + (end.y - start.y) * share,
  };
  return centredOn(centre, zoom, view);
}

/**
 * Where a glide has the camera once so much of its time has gone; `to` itself once it is over,
 * or when it takes no time.
 *
 * @param elapsed - How long since the glide began, in milliseconds.
 */
export function glideAt(
  from: CameraState,
  to: CameraState,
  view: ViewSize,
  elapsed: number,
  options: GlideOptions = {}
): CameraState {
  const { ms = 0, ease = "in-out-cubic", interpolation = "geometric" } = options;
  if (ms <= 0 || elapsed >= ms) {
    return to;
  }
  return between(from, to, view, eased(elapsed / ms, ease), interpolation);
}

/**
 * Glides a camera to a view, a frame at a time, and returns what stops the glide. It stops by
 * itself when it arrives, and when anything else moves the camera. A glide that takes no time
 * puts the camera there at once and asks for no frame.
 *
 * @param frame - What runs a callback at the next frame; a page hands in its `requestAnimationFrame`.
 */
export function glide(
  camera: Glidable,
  to: CameraState,
  view: ViewSize,
  options: GlideOptions,
  frame: Frame
): () => void {
  if ((options.ms ?? 0) <= 0) {
    camera.set(to);
    return () => {};
  }
  const from = camera.current;
  let last = from;
  let startedAt: number | undefined;
  let isStopped = false;
  const step = (time: number): void => {
    // The camera is no longer where this glide left it: something else has moved it.
    if (isStopped || camera.current !== last) {
      return;
    }
    startedAt ??= time;
    last = glideAt(from, to, view, time - startedAt, options);
    camera.set(last);
    if (last !== to) {
      frame(step);
    }
  };
  frame(step);
  return () => {
    isStopped = true;
  };
}
