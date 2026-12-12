/**
 * ─ The flat camera ─
 *
 * One camera over a flat world without edges: it holds where it looks,
 * takes its options, and offers every move the package has, each told
 * to whoever listens. It listens to nothing itself and names no
 * browser: a page hands it presses, scrolls and a clock, and draws the
 * world from what it says.
 */

import {
  pan,
  screenToWorld,
  UNLIMITED_ZOOM,
  worldToScreen,
  zoomAbout,
  type CameraState,
  type ZoomLimits,
} from "./camera-math.js";
import type { CoastOptions } from "./coast.js";
import {
  bringIntoView,
  centredOn,
  fitToRect,
  visibleRect,
  type FitOptions,
  type IntoViewOptions,
} from "./fit.js";
import type { Point, ViewSize, WorldRect } from "./geometry.js";
import { glide, type GlideOptions } from "./glide.js";
import { Motion, type CameraClock } from "./motion.js";
import type { PinchStep } from "./pinch.js";
import { wheelIntent, type WheelInput, type WheelOptions } from "./wheel.js";

/** How a camera reads a scroll, and how long its zoom takes to arrive. */
export interface ScrollOptions extends WheelOptions {
  /**
   * About how long a scroll's zoom takes to arrive, in milliseconds, a run of scrolls blending
   * into one move; at 0 each scroll zooms at once.
   *
   * @default 0
   */
  readonly smoothMs?: number;
}

/** What a flat camera is set up with. Everything left out takes the value that does least. */
export interface CameraOptions {
  /**
   * The least and the most the camera zooms.
   *
   * @default UNLIMITED_ZOOM
   */
  readonly limits?: ZoomLimits;
  /**
   * What a scroll does.
   *
   * @default {}
   */
  readonly wheel?: ScrollOptions;
  /** How the camera carries on after a drag is let go; left out, it stops where it is let go. */
  readonly coast?: CoastOptions;
  /**
   * How the camera glides when it is sent somewhere.
   *
   * @default {}
   */
  readonly glide?: GlideOptions;
  /**
   * How a fit frames a box; the camera's own limits are used unless these name others.
   *
   * @default {}
   */
  readonly fit?: FitOptions;
  /**
   * What bringing a box into view keeps clear.
   *
   * @default {}
   */
  readonly intoView?: IntoViewOptions;
  /**
   * How much one step of zoom zooms, as a zoom in or out button takes it.
   *
   * @default 1.25
   */
  readonly zoomStep?: number;
}

/** What hears of each place a camera comes to. */
export type CameraListener = (state: CameraState) => void;

/** A camera over a flat world: where it looks, and every way of moving it. */
export class Camera {
  /** The camera's options, read afresh at each use: give it new ones and they hold from then on. */
  options: CameraOptions;

  private state: CameraState;
  private readonly listeners = new Set<CameraListener>();
  private readonly motion: Motion;
  private stopGlide = (): void => {};

  /**
   * @param clock - What paces the camera's own motion.
   * @param start - Where the camera looks first; the world's origin at the view's top left, at a zoom of 1, when left out.
   */
  constructor(
    private readonly clock: CameraClock,
    options: CameraOptions = {},
    start: CameraState = { x: 0, y: 0, zoom: 1 }
  ) {
    this.options = options;
    this.state = start;
    this.motion = new Motion(clock, {
      pan: (dx, dy) => this.set(pan(this.state, dx, dy)),
      advance: (amount, anchor) =>
        this.set(zoomAbout(this.state, anchor, Math.exp(amount), this.limits)),
    });
  }

  /** Where the camera looks now. */
  get current(): CameraState {
    return this.state;
  }

  /** Puts the camera somewhere, and tells every listener. A glide under way ends, since it is no longer where the glide left it. */
  set(state: CameraState): void {
    this.state = state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }

  /** Hears of each place the camera comes to; returns what stops the hearing. */
  onChange(listener: CameraListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Stops the camera where it is: its glide, its carrying on and its eased zoom, as a press on the canvas does. */
  hold(): void {
    this.stopGlide();
    this.motion.hold();
  }

  /** Pans by a distance on screen, as a drag does. */
  panBy(dx: number, dy: number): void {
    this.set(pan(this.state, dx, dy));
  }

  /** Zooms by a factor about a point on screen, at once, inside the camera's limits. */
  zoomAt(anchor: Point, factor: number): void {
    this.set(zoomAbout(this.state, anchor, factor, this.limits));
  }

  /**
   * Zooms by steps about the middle of the view, gliding there: 1 is a step in, -1 a step out.
   *
   * @param steps - How many of the options' zoom steps, in for more than 0, out for less.
   */
  zoomBy(steps: number, view: ViewSize): void {
    const middle = { x: view.width / 2, y: view.height / 2 };
    const factor = (this.options.zoomStep ?? 1.25) ** steps;
    this.glideTo(zoomAbout(this.state, middle, factor, this.limits), view);
  }

  /** Takes one step of a pinch: pans with the point between the fingers, and zooms about it. */
  pinch(step: PinchStep): void {
    this.set(zoomAbout(pan(this.state, step.dx, step.dy), step.anchor, step.factor, this.limits));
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
    this.stopGlide();
    if (intent.kind === "pan") {
      this.panBy(intent.dx, intent.dy);
      return true;
    }
    const { min, max } = this.limits;
    this.motion.fly(
      Math.log(this.state.zoom),
      Math.log(intent.factor),
      at,
      options.smoothMs ?? 0,
      (amount) => Math.min(Math.log(max), Math.max(Math.log(min), amount))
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

  /** Glides to a view as the options say, or goes there at once when they give no time or less motion is asked for. */
  glideTo(to: CameraState, view: ViewSize): void {
    this.hold();
    const isAtOnce = this.clock.isMotionReduced?.() === true;
    const options = isAtOnce ? { ...this.options.glide, ms: 0 } : (this.options.glide ?? {});
    this.stopGlide = glide(this, to, view, options, this.clock.frame);
  }

  /** Glides to where a box of the world fits the view, as the options' fit says. */
  fit(view: ViewSize, rect: WorldRect): void {
    this.glideTo(this.fitted(view, rect), view);
  }

  /** The camera that fits a box of the world to the view, as the options' fit says, without going there. */
  fitted(view: ViewSize, rect: WorldRect): CameraState {
    return fitToRect(view, rect, { limits: this.limits, ...this.options.fit });
  }

  /** Glides to put a point of the world at the middle of the view, at the zoom it has. */
  centreOn(point: Point, view: ViewSize): void {
    this.glideTo(centredOn(point, this.state.zoom, view, this.options.fit?.clear), view);
  }

  /** Glides the least that brings a box of the world into view; stays put when it already is. */
  bringIntoView(view: ViewSize, rect: WorldRect): void {
    this.glideTo(bringIntoView(this.state, view, rect, this.options.intoView), view);
  }

  /** The point of the world at a point on screen. */
  toWorld(point: Point): Point {
    return screenToWorld(this.state, point);
  }

  /** Where a point of the world shows on screen. */
  toScreen(point: Point): Point {
    return worldToScreen(this.state, point);
  }

  /** The part of the world the camera shows in a view. */
  visible(view: ViewSize): WorldRect {
    return visibleRect(this.state, view, this.options.fit?.clear);
  }

  private get limits(): ZoomLimits {
    return this.options.limits ?? UNLIMITED_ZOOM;
  }
}
