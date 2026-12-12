/**
 * ─ The flat camera's maths ─
 *
 * A flat camera is one transform over a world without edges: a point of
 * the world shows at `point * zoom + offset`, where the offset is where
 * the world's origin lands on screen. That is a DOM transform, an SVG
 * group's and a pixi.js container's position and scale alike, so what
 * draws the world takes the state as it is. Every move here is pure: it
 * takes a camera and returns another.
 */

import type { Point } from "./geometry.js";

/** A flat camera: where the world's origin lands on screen, and how many screen pixels a world unit takes. */
export interface CameraState {
  readonly x: number;
  readonly y: number;
  /** Screen pixels to a world unit; more than 0. */
  readonly zoom: number;
}

/** The least and the most a camera may zoom, both included; the least no more than the most. */
export interface ZoomLimits {
  readonly min: number;
  readonly max: number;
}

/** Zoom limits that limit nothing: what a camera has when it is given none. */
export const UNLIMITED_ZOOM: ZoomLimits = { min: 0, max: Number.POSITIVE_INFINITY };

/** Where a point of the world shows on screen. */
export function worldToScreen(camera: CameraState, point: Point): Point {
  return { x: point.x * camera.zoom + camera.x, y: point.y * camera.zoom + camera.y };
}

/** The point of the world that shows at a point on screen. */
export function screenToWorld(camera: CameraState, point: Point): Point {
  return { x: (point.x - camera.x) / camera.zoom, y: (point.y - camera.y) / camera.zoom };
}

/**
 * The camera moved by a distance on screen, as a drag moves it: the world follows the pointer.
 *
 * @param dx - How far across, in screen pixels.
 * @param dy - How far down, in screen pixels.
 */
export function pan(camera: CameraState, dx: number, dy: number): CameraState {
  return { x: camera.x + dx, y: camera.y + dy, zoom: camera.zoom };
}

/**
 * A zoom brought inside the limits.
 *
 * @param limits - The least and the most zoom; left out, nothing limits it.
 */
export function clampZoom(zoom: number, limits: ZoomLimits = UNLIMITED_ZOOM): number {
  return Math.min(limits.max, Math.max(limits.min, zoom));
}

/**
 * The camera zoomed by a factor, the world point under an anchor on screen staying where it is.
 * The zoom is brought inside the limits first, so the anchor still holds when a limit stops it.
 *
 * @param anchor - A point on screen, such as the pointer's.
 * @param factor - More than 1 zooms in, less than 1 out; more than 0.
 * @param limits - The least and the most zoom; left out, nothing limits it.
 */
export function zoomAbout(
  camera: CameraState,
  anchor: Point,
  factor: number,
  limits: ZoomLimits = UNLIMITED_ZOOM
): CameraState {
  const zoom = clampZoom(camera.zoom * factor, limits);
  const ratio = zoom / camera.zoom;
  return {
    x: anchor.x - (anchor.x - camera.x) * ratio,
    y: anchor.y - (anchor.y - camera.y) * ratio,
    zoom,
  };
}
