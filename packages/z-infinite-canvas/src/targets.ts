/**
 * ─ What a camera writes to ─
 *
 * A camera only holds where it looks; something has to be moved by it.
 * Each of these starts writing a camera's every change to one thing: a
 * DOM element, an SVG group, a layer of a deep world, or a function of
 * the caller's own, which serves a canvas, pixi.js or WebGL. Each
 * returns what stops the writing and puts the thing back as it was.
 */

import type { Camera } from "./camera.js";
import type { CameraState } from "./camera-math.js";
import type { DepthCamera } from "./depth-camera.js";
import type { DepthState } from "./depth-math.js";
import type { ViewSize } from "./geometry.js";
import { cssTransform, layerCamera, svgTransform } from "./transform.js";

/** How a camera is written to an element. Everything left out takes the value that does least. */
export interface TargetOptions {
  /**
   * A custom property to carry the zoom as well, such as `--zoom`, for what is drawn at a size
   * of its own on screen; left out, none is written.
   */
  readonly zoomProperty?: string;
  /**
   * What the element's `will-change` is while it is written to: `"transform"` asks the browser
   * for a layer of its own ahead of time.
   *
   * @default "auto"
   */
  readonly willChange?: "auto" | "transform";
}

/** How a layer of a deep world is written to an element. */
export interface LayerOptions extends TargetOptions {
  /** How far ahead the layer is before the camera travels, in world units. */
  readonly depth: number;
  /** The size of the view the layer shows in, read at each change. */
  view(): ViewSize;
  /**
   * How near the layer may come and still show; nearer, it is hidden.
   *
   * @default 0
   */
  readonly nearest?: number;
}

/** An element with a style of its own: an HTML one or an SVG one. */
type Styled = HTMLElement | SVGElement;

/**
 * Writes a camera's every change to a function of the caller's own, starting with where it is
 * now: for a canvas, pixi.js, WebGL or anything else the caller draws.
 *
 * @returns What stops the writing.
 */
export function writeTo(camera: Camera, write: (state: CameraState) => void): () => void;
export function writeTo(camera: DepthCamera, write: (state: DepthState) => void): () => void;
export function writeTo(
  camera: Camera | DepthCamera,
  write: ((state: CameraState) => void) | ((state: DepthState) => void)
): () => void {
  // Each camera is paired with its own kind of writer by the two signatures above.
  const heard = write as (state: CameraState | DepthState) => void;
  heard(camera.current);
  return (camera as Camera).onChange(heard);
}

/** Readies an element to be moved from its top left, and returns what puts it back. */
function held(element: Styled, options: TargetOptions): () => void {
  const { transform, transformOrigin, willChange } = element.style;
  element.style.transformOrigin = "0 0";
  if (options.willChange === "transform") {
    element.style.willChange = "transform";
  }
  return () => {
    element.style.transform = transform;
    element.style.transformOrigin = transformOrigin;
    element.style.willChange = willChange;
    if (options.zoomProperty !== undefined) {
      element.style.removeProperty(options.zoomProperty);
    }
  };
}

/** Writes a flat camera to an element's own style, with the zoom as a property where asked. */
function place(element: Styled, state: CameraState, options: TargetOptions): void {
  element.style.transform = cssTransform(state);
  if (options.zoomProperty !== undefined) {
    element.style.setProperty(options.zoomProperty, String(state.zoom));
  }
}

/**
 * Writes a flat camera to an element's CSS transform, from the element's top left: the element
 * holds the world, in the world's own pixels.
 *
 * @returns What stops the writing, the element's transform as it was.
 */
export function writeToElement(
  camera: Camera,
  element: Styled,
  options: TargetOptions = {}
): () => void {
  const restore = held(element, options);
  const stop = writeTo(camera, (state) => place(element, state, options));
  return () => {
    stop();
    restore();
  };
}

/**
 * Writes a flat camera to an SVG group's `transform` attribute: the group holds the world, in
 * the world's own units.
 *
 * @returns What stops the writing, the group's attribute as it was.
 */
export function writeToSvg(
  camera: Camera,
  group: SVGElement,
  options: TargetOptions = {}
): () => void {
  const before = group.getAttribute("transform");
  const { willChange } = group.style;
  if (options.willChange === "transform") {
    group.style.willChange = "transform";
  }
  const stop = writeTo(camera, (state) => {
    group.setAttribute("transform", svgTransform(state));
    if (options.zoomProperty !== undefined) {
      group.style.setProperty(options.zoomProperty, String(state.zoom));
    }
  });
  return () => {
    stop();
    group.style.willChange = willChange;
    if (options.zoomProperty !== undefined) {
      group.style.removeProperty(options.zoomProperty);
    }
    if (before === null) {
      group.removeAttribute("transform");
    } else {
      group.setAttribute("transform", before);
    }
  };
}

/**
 * Writes a depth camera to one layer of its world: an element that holds what is at one depth,
 * moved and scaled as that depth is seen, and hidden once the camera has reached it.
 *
 * @returns What stops the writing, the element's transform as it was and on show.
 */
export function writeToLayer(
  camera: DepthCamera,
  element: Styled,
  options: LayerOptions
): () => void {
  const restore = held(element, options);
  const stop = writeTo(camera, (state) => {
    const seen = layerCamera(state, options.view(), options.depth, options.nearest);
    element.toggleAttribute("hidden", seen === undefined);
    if (seen !== undefined) {
      place(element, seen, options);
    }
  });
  return () => {
    stop();
    element.removeAttribute("hidden");
    restore();
  };
}
