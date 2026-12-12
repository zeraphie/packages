/**
 * ─ Gliding ─
 *
 * A flat camera's move from one view to another over a time, along one
 * of two paths. By its numbers, the offset and the zoom each move
 * evenly, as a CSS transition moves a transform. By its middle, the
 * world point at the middle of the view travels in a straight line and
 * the zoom changes by ratio, so a glide that halves the zoom is the
 * reverse of one that doubles it. Where a glide is at a moment is pure;
 * the runner paces it with frames it is handed, and stops the moment
 * anything else moves the camera, so a person's own drag always wins.
 */

import { screenToWorld, type CameraState } from "./camera-math.js";
import { centredOn } from "./fit.js";
import type { ViewSize } from "./geometry.js";

/**
 * How a glide moves through its time: at one speed; slow at both ends; fast first and slowing;
 * or an approach, which covers most of the way at once and settles.
 */
export type Ease = "linear" | "in-out" | "out" | "approach";

/**
 * The path a glide takes: its offset and zoom each moved evenly, or the world point at the
 * middle of the view moved in a straight line with the zoom changing by ratio.
 */
export type GlidePath = "offset" | "middle";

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
   * @default "linear"
   */
  readonly ease?: Ease;
  /**
   * The path it takes there.
   *
   * @default "middle"
   */
  readonly path?: GlidePath;
}

/** A camera a glide can move: it says where it is, and takes where to be. */
export interface Glidable {
  readonly current: CameraState;
  set(state: CameraState): void;
}

/** What runs a callback at the next frame, with the time in milliseconds: a browser's `requestAnimationFrame`. */
export type Frame = (callback: (time: number) => void) => unknown;

// How sharply an approach closes in: it has e to the minus this left to go when its time is up,
// a quarter of a percent, and that last step is closed.
const APPROACH_SHARPNESS = 6;

/**
 * How far along a glide is, from 0 to 1, once its ease has shaped its time.
 *
 * @param t - How much of its time has gone, from 0 to 1; anything outside is held to the nearer end.
 */
export function eased(t: number, ease: Ease = "linear"): number {
  const x = Math.min(1, Math.max(0, t));
  if (ease === "in-out") {
    return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  }
  if (ease === "out") {
    return 1 - (1 - x) ** 3;
  }
  if (ease === "approach") {
    return (1 - Math.exp(-APPROACH_SHARPNESS * x)) / (1 - Math.exp(-APPROACH_SHARPNESS));
  }
  return x;
}

/**
 * The camera part of the way from one view to another, along a path: by its offset, each of its
 * numbers a share of the way; by its middle, the world point at the view's middle a share of the
 * way along a straight line and the zoom the same share of the way by ratio.
 *
 * @param share - How far along, from 0 at `from` to 1 at `to`.
 * @param path - The path taken; by its middle when left out.
 */
export function between(
  from: CameraState,
  to: CameraState,
  view: ViewSize,
  share: number,
  path: GlidePath = "middle"
): CameraState {
  if (share <= 0) {
    return from;
  }
  if (share >= 1) {
    return to;
  }
  if (path === "offset") {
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
  const { ms = 0, ease = "linear", path = "middle" } = options;
  if (ms <= 0 || elapsed >= ms) {
    return to;
  }
  return between(from, to, view, eased(elapsed / ms, ease), path);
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
