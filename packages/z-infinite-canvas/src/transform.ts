/**
 * ─ A camera as a transform ─
 *
 * What a camera comes to when it is written down: the transform a DOM
 * element takes, the one an SVG group takes, and for a world with
 * depth, the flat camera each of its layers is seen through. Nothing
 * here touches a page; these are the words that get written.
 */

import type { CameraState } from "./camera-math.js";
import { layerToScreen, scaleAt, type DepthState } from "./depth-math.js";
import type { ViewSize } from "./geometry.js";

/**
 * A flat camera as a CSS transform, for an element whose transform origin is its top left: the
 * world's origin moved to its place on screen, then the world scaled. Nothing is rounded, so a
 * slow pan moves smoothly between pixels.
 */
export function cssTransform({ x, y, zoom }: CameraState): string {
  return `translate(${x}px, ${y}px) scale(${zoom})`;
}

/** A flat camera as an SVG `transform` attribute, for a group drawn in the world's own units. */
export function svgTransform({ x, y, zoom }: CameraState): string {
  return `translate(${x} ${y}) scale(${zoom})`;
}

/**
 * The flat camera a layer of a deep world is seen through: where the layer's own origin lands on
 * screen, and how many screen pixels one of its units takes. None for a layer the camera has
 * reached or passed, which is behind it.
 *
 * @param depth - How far ahead the layer was before the camera travelled, in world units.
 * @param nearest - How near a layer may come and still show; at 0, until the camera reaches it.
 */
export function layerCamera(
  camera: DepthState,
  view: ViewSize,
  depth: number,
  nearest = 0
): CameraState | undefined {
  const distance = depth - camera.travel;
  if (distance <= nearest) {
    return undefined;
  }
  const origin = layerToScreen(camera, view, { x: 0, y: 0 }, distance);
  return { x: origin.x, y: origin.y, zoom: scaleAt(distance) };
}
