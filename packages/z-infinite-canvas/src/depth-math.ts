/**
 * ─ The depth camera's maths ─
 *
 * A depth camera looks into a world of layers at different distances:
 * it holds the world point at the middle of its view, and how far
 * forward it has travelled. A layer one unit ahead, the focal plane,
 * shows a world unit as a screen pixel; nearer layers show larger and
 * move more under a drag, which is parallax. Zooming is travelling
 * forward. Every move here is pure: it takes a camera and returns
 * another.
 */

import type { Point, ViewSize } from "./geometry.js";

/** A depth camera: the world point at the middle of its view, and how far forward it has travelled, in world units. */
export interface DepthState {
  readonly x: number;
  readonly y: number;
  readonly travel: number;
}

/** How many screen pixels a world unit takes on a layer a distance ahead: one on the focal plane, a unit ahead. */
export function scaleAt(distance: number): number {
  return 1 / distance;
}

/**
 * Where a point of a layer shows on screen.
 *
 * @param distance - How far ahead of the camera the layer is; more than 0.
 */
export function layerToScreen(
  camera: DepthState,
  size: ViewSize,
  point: Point,
  distance: number
): Point {
  const scale = scaleAt(distance);
  return {
    x: (point.x - camera.x) * scale + size.width / 2,
    y: (point.y - camera.y) * scale + size.height / 2,
  };
}

/**
 * The point of a layer that shows at a point on screen.
 *
 * @param distance - How far ahead of the camera the layer is; more than 0.
 */
export function screenToLayer(
  camera: DepthState,
  size: ViewSize,
  point: Point,
  distance: number
): Point {
  const scale = scaleAt(distance);
  return {
    x: camera.x + (point.x - size.width / 2) / scale,
    y: camera.y + (point.y - size.height / 2) / scale,
  };
}

/**
 * The camera moved by a distance on screen, as a drag moves it: the focal plane follows the
 * pointer, nearer layers move more and farther ones less.
 *
 * @param dx - How far across, in screen pixels.
 * @param dy - How far down, in screen pixels.
 */
export function panDepth(camera: DepthState, dx: number, dy: number): DepthState {
  return { x: camera.x - dx, y: camera.y - dy, travel: camera.travel };
}

/**
 * How far forward a zoom by a factor asks the camera to travel: as far as grows the focal plane
 * by that factor.
 *
 * @param factor - More than 1 travels forward, less than 1 back; more than 0.
 */
export function travelForZoom(factor: number): number {
  return 1 - 1 / factor;
}

/**
 * A travel brought inside a range either side of where the camera started.
 *
 * @param range - How far it may travel either way, in world units; left out, nothing limits it.
 */
export function clampTravel(travel: number, range = Number.POSITIVE_INFINITY): number {
  return Math.min(range, Math.max(-range, travel));
}

/**
 * The camera travelled forward toward the point under an anchor on screen. It moves along the
 * line through that point, so what is under the anchor stays under it at every depth. The travel
 * is brought inside the range first, so the anchor still holds when the range stops it.
 *
 * @param anchor - A point on screen, such as the pointer's.
 * @param forward - How far to travel, in world units; less than 0 travels back.
 * @param range - How far the camera may travel either way; left out, nothing limits it.
 */
export function travelToward(
  camera: DepthState,
  size: ViewSize,
  anchor: Point,
  forward: number,
  range = Number.POSITIVE_INFINITY
): DepthState {
  const travel = clampTravel(camera.travel + forward, range);
  const travelled = travel - camera.travel;
  return {
    x: camera.x + travelled * (anchor.x - size.width / 2),
    y: camera.y + travelled * (anchor.y - size.height / 2),
    travel,
  };
}
