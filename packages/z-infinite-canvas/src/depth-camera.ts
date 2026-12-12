/**
 * ─ The depth camera ─
 *
 * One camera looking into a world of layers at different distances: it
 * holds the point at the middle of its view and how far forward it has
 * travelled, takes its options, and offers the moves such a camera
 * has, each told to whoever listens. Zooming is travelling toward what
 * is under the pointer. It listens to nothing itself and names no
 * browser.
 */

import type { CoastOptions } from "./coast.js";
import type { ScrollOptions } from "./camera.js";
import {
  clampTravel,
  panDepth,
  travelForZoom,
  travelToward,
  type DepthState,
} from "./depth-math.js";
import type { Point, ViewSize } from "./geometry.js";
import { Motion, type CameraClock } from "./motion.js";
import type { PinchStep } from "./pinch.js";
import { wheelIntent, type WheelInput } from "./wheel.js";

/** What a depth camera is set up with. Everything left out takes the value that does least. */
export interface DepthCameraOptions {
  /**
   * How far the camera may travel in or out from where it starts, in world units.
   *
   * @default Infinity
   */
  readonly travelRange?: number;
  /**
   * What a scroll does.
   *
   * @default {}
   */
  readonly wheel?: ScrollOptions;
  /** How the camera carries on after a drag is let go; left out, it stops where it is let go. */
  readonly coast?: CoastOptions;
  /**
   * How much one step of zoom zooms, as a zoom in or out key takes it.
   *
   * @default 1.25
   */
  readonly zoomStep?: number;
}

/** What hears of each place a depth camera comes to. */
export type DepthCameraListener = (state: DepthState) => void;

/** A camera over a world with depth: where it looks, and every way of moving it. */
export class DepthCamera {
  /** The camera's options, read afresh at each use: give it new ones and they hold from then on. */
  options: DepthCameraOptions;

  private state: DepthState;
  private readonly listeners = new Set<DepthCameraListener>();
  private readonly motion: Motion;
  // The view the camera was last moved in, which travelling toward a point is measured in.
  private view: ViewSize = { width: 0, height: 0 };

  /**
   * @param clock - What paces the camera's own motion.
   * @param start - Where the camera looks first; the world's origin, not yet travelled, when left out.
   */
  constructor(
    clock: CameraClock,
    options: DepthCameraOptions = {},
    start: DepthState = { x: 0, y: 0, travel: 0 }
  ) {
    this.options = options;
    this.state = start;
    this.motion = new Motion(clock, {
      pan: (dx, dy) => this.set(panDepth(this.state, dx, dy)),
      advance: (amount, anchor) =>
        this.set(travelToward(this.state, this.view, anchor, amount, this.options.travelRange)),
    });
  }

  /** Where the camera looks now. */
  get current(): DepthState {
    return this.state;
  }

  /** Puts the camera somewhere, and tells every listener. */
  set(state: DepthState): void {
    this.state = state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }

  /** Hears of each place the camera comes to; returns what stops the hearing. */
  onChange(listener: DepthCameraListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Stops the camera where it is: its carrying on and its eased travel, as a press on the canvas does. */
  hold(): void {
    this.motion.hold();
  }

  /** Pans by a distance on screen, as a drag does: the focal plane follows the pointer. */
  panBy(dx: number, dy: number): void {
    this.set(panDepth(this.state, dx, dy));
  }

  /**
   * Zooms by a factor about a point of the view, at once, by travelling toward what is under it
   * as far as grows the focal plane by that factor, inside the camera's range.
   */
  zoomAt(anchor: Point, factor: number, view: ViewSize): void {
    this.view = view;
    const range = this.options.travelRange;
    this.set(travelToward(this.state, view, anchor, travelForZoom(factor), range));
  }

  /**
   * Zooms by steps about the middle of the view, at once: 1 is a step in, -1 a step out.
   *
   * @param steps - How many of the options' zoom steps, in for more than 0, out for less.
   */
  zoomBy(steps: number, view: ViewSize): void {
    const middle = { x: view.width / 2, y: view.height / 2 };
    this.zoomAt(middle, (this.options.zoomStep ?? 1.25) ** steps, view);
  }

  /** Takes one step of a pinch: pans with the point between the fingers, and travels about it. */
  pinch(step: PinchStep, view: ViewSize): void {
    this.panBy(step.dx, step.dy);
    this.zoomAt(step.anchor, step.factor, view);
  }

  /**
   * Takes a scroll at a point of the view, as the options' mode reads it, and says whether it
   * did anything with it; when it did not, the scroll is the page's.
   *
   * @param at - Where the pointer is, counted from the view's top left.
   */
  scroll(input: WheelInput, view: ViewSize, at: Point): boolean {
    const options = this.options.wheel ?? {};
    const intent = wheelIntent(input, view, options);
    if (intent.kind === "none") {
      return false;
    }
    if (intent.kind === "pan") {
      this.panBy(intent.dx, intent.dy);
      return true;
    }
    this.view = view;
    const range = this.options.travelRange;
    this.motion.fly(
      this.state.travel,
      travelForZoom(intent.factor),
      at,
      options.smoothMs ?? 0,
      (travel) => clampTravel(travel, range)
    );
    return true;
  }

  /**
   * Lets go of a drag moving at a speed, in pixels a millisecond each way: the camera carries on
   * as the options say, or stays where it is.
   */
  release(velocity: Point): void {
    this.motion.carryOn(velocity, this.options.coast);
  }
}
