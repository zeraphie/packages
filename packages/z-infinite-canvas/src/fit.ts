/**
 * ─ Fitting and finding ─
 *
 * Where a flat camera has to be to show something: a box of the world
 * fitted to the view, a point at the view's middle, a box brought into
 * view by the least move. And the other way round, the part of the
 * world a camera shows. Each leaves clear what covers the view's edges,
 * so the world is fitted to the room that is left.
 */

import { clampZoom, type CameraState, type ZoomLimits, UNLIMITED_ZOOM } from "./camera-math.js";
import type { Insets, Point, ViewSize, WorldRect } from "./geometry.js";

/** The part of a box that shows when it is too big to fit: its middle, or one of its corners. */
export type FitLocation = "centre" | "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** How a box of the world is fitted to a view. Everything left out takes the value that does least. */
export interface FitOptions {
  /**
   * The least and the most zoom the fit may land on.
   *
   * @default UNLIMITED_ZOOM
   */
  readonly limits?: ZoomLimits;
  /**
   * Screen pixels kept clear all round the box.
   *
   * @default 0
   */
  readonly padding?: number;
  /**
   * The most the fit zooms in: at 1, a box smaller than the view sits at its own size rather
   * than being blown up to fill it.
   *
   * @default Infinity
   */
  readonly most?: number;
  /**
   * The least the fit zooms out: a box too big to fit at this zoom is shown in part, as `whenTooBig` says.
   *
   * @default 0
   */
  readonly least?: number;
  /**
   * The view's edges kept clear of the box, beyond the padding.
   *
   * @default {}
   */
  readonly clear?: Insets;
  /**
   * Which part of a box shows when it cannot fit: its middle, or one of its corners. Along a
   * side where the box does fit, it sits in the middle whatever this says.
   *
   * @default "centre"
   */
  readonly whenTooBig?: FitLocation;
}

/** What bringing a box into view keeps clear. */
export interface IntoViewOptions {
  /**
   * Screen pixels kept between the box and the view's edges.
   *
   * @default 0
   */
  readonly margin?: number;
  /**
   * The view's edges kept clear of the box, beyond the margin.
   *
   * @default {}
   */
  readonly clear?: Insets;
}

// Which end of a box each location shows, across and down: -1 its start, 1 its far end, 0 its middle.
const ENDS: Readonly<Record<FitLocation, readonly [number, number]>> = {
  centre: [0, 0],
  "top-left": [-1, -1],
  "top-right": [1, -1],
  "bottom-left": [-1, 1],
  "bottom-right": [1, 1],
};

// The part of a view that is not kept clear, in screen pixels.
interface Room {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The camera that shows a box of the world in a view: as close as fits it, in the middle of the
 * room the view has left. A box with no size is put at the room's middle at a zoom of 1.
 */
export function fitToRect(view: ViewSize, rect: WorldRect, options: FitOptions = {}): CameraState {
  const { limits = UNLIMITED_ZOOM, padding = 0, least = 0, whenTooBig = "centre" } = options;
  const most = options.most ?? Number.POSITIVE_INFINITY;
  const room = roomOf(view, options.clear, padding);
  const width = rect.right - rect.left;
  const height = rect.bottom - rect.top;
  const fitted = Math.min(most, room.width / width, room.height / height);
  const zoom = clampZoom(Math.max(least, Number.isFinite(fitted) ? fitted : 1), limits);
  // Along one axis: in the middle of the room, or, when it cannot fit, with the end asked for
  // showing; `end` is -1 for the box's start, 1 for its far end, 0 for its middle.
  const place = (
    start: number,
    length: number,
    from: number,
    space: number,
    end: number
  ): number => {
    const spare = space - length * zoom;
    const share = spare < 0 ? (end + 1) / 2 : 0.5;
    return from + spare * share - start * zoom;
  };
  const [across, down] = ENDS[whenTooBig];
  return {
    x: place(rect.left, width, room.left, room.width, across),
    y: place(rect.top, height, room.top, room.height, down),
    zoom,
  };
}

/**
 * The camera that puts a point of the world at the middle of a view, at a zoom.
 *
 * @param clear - The view's edges kept clear; the point goes to the middle of what is left.
 */
export function centredOn(
  point: Point,
  zoom: number,
  view: ViewSize,
  clear: Insets = {}
): CameraState {
  const room = roomOf(view, clear, 0);
  return {
    x: room.left + room.width / 2 - point.x * zoom,
    y: room.top + room.height / 2 - point.y * zoom,
    zoom,
  };
}

/**
 * The part of the world a camera shows in a view.
 *
 * @param clear - The view's edges that are covered; what lies under them is left out.
 */
export function visibleRect(camera: CameraState, view: ViewSize, clear: Insets = {}): WorldRect {
  const room = roomOf(view, clear, 0);
  return {
    left: (room.left - camera.x) / camera.zoom,
    top: (room.top - camera.y) / camera.zoom,
    right: (room.left + room.width - camera.x) / camera.zoom,
    bottom: (room.top + room.height - camera.y) / camera.zoom,
  };
}

/**
 * The camera moved the least that brings a box of the world into view, its zoom kept. A box
 * already in view moves nothing; one too big for the room shows from its top left.
 */
export function bringIntoView(
  camera: CameraState,
  view: ViewSize,
  rect: WorldRect,
  options: IntoViewOptions = {}
): CameraState {
  const room = roomOf(view, options.clear, options.margin ?? 0);
  // Along one axis, on screen: how far to move so the stretch from `start` to `end` lies in the room.
  const shift = (start: number, end: number, from: number, space: number): number => {
    if (end - start > space || start < from) {
      return from - start;
    }
    return end > from + space ? from + space - end : 0;
  };
  const left = rect.left * camera.zoom + camera.x;
  const top = rect.top * camera.zoom + camera.y;
  const right = rect.right * camera.zoom + camera.x;
  const bottom = rect.bottom * camera.zoom + camera.y;
  return {
    x: camera.x + shift(left, right, room.left, room.width),
    y: camera.y + shift(top, bottom, room.top, room.height),
    zoom: camera.zoom,
  };
}

// A view with its clear edges and a margin taken off; never less than a pixel either way, so a
// view with no room left still gives a camera.
function roomOf(view: ViewSize, clear: Insets = {}, margin: number): Room {
  const left = (clear.left ?? 0) + margin;
  const top = (clear.top ?? 0) + margin;
  return {
    left,
    top,
    width: Math.max(1, view.width - left - (clear.right ?? 0) - margin),
    height: Math.max(1, view.height - top - (clear.bottom ?? 0) - margin),
  };
}
