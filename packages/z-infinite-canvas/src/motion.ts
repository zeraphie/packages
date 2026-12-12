/**
 * ─ A camera's own motion ─
 *
 * What a camera of either kind does without being pushed: it carries
 * on after a drag is let go, and it flies to where a scroll asked it to
 * zoom, easing there, a run of scrolls adding up into one flight. Both
 * are paced by frames the camera is handed, and both stop the moment
 * the camera is held. This knows nothing of what a camera's state is:
 * it tells its camera how far to pan and how far to advance.
 */

import { coasted, coastFrom, type Coast, type CoastOptions } from "./coast.js";
import { damped, dampedToward, type Damped } from "./damp.js";
import type { Point } from "./geometry.js";
import type { Frame } from "./glide.js";

/** What a camera is handed to pace itself by, so it names no browser. */
export interface CameraClock {
  /** What runs a callback at the next frame, with the time in milliseconds: a page hands in its `requestAnimationFrame`. */
  readonly frame: Frame;
  /**
   * Whether less motion is asked for now; when it is, the camera neither carries on nor eases,
   * and goes where it is sent at once.
   *
   * @default () => false
   */
  readonly isMotionReduced?: () => boolean;
}

/** What a motion moves: a camera that pans by screen pixels, and advances its zoom by an amount about a point. */
export interface Moved {
  pan(dx: number, dy: number): void;
  /**
   * Advances the camera's zoom by an amount, in whatever the camera counts its zoom in, about an
   * anchor on screen.
   */
  advance(amount: number, anchor: Point): void;
}

/** A camera's carrying on and its eased zoom, stepped by frames. */
export class Motion {
  private coast: Coast | undefined;
  // The eased zoom: where it has got to, where it is going, how long it takes, and about what.
  private flown: Damped = damped();
  private target = 0;
  private smoothMs = 0;
  private anchor: Point = { x: 0, y: 0 };
  private isFlying = false;
  private steppedAt: number | undefined;
  private isAsked = false;

  constructor(
    private readonly clock: CameraClock,
    private readonly moved: Moved
  ) {}

  /** Whether the camera is still carrying on or flying. */
  get isMoving(): boolean {
    return this.coast !== undefined || this.isFlying;
  }

  /** Stops the carrying on and the flight where they are, as a press does. */
  hold(): void {
    this.coast = undefined;
    this.isFlying = false;
  }

  /**
   * Carries on from a drag let go at a speed; does nothing with no options, when less motion is
   * asked for, or when it was let go too slowly.
   */
  carryOn(velocity: Point, options: CoastOptions | undefined): void {
    this.coast = undefined;
    if (options === undefined || this.clock.isMotionReduced?.() === true) {
      return;
    }
    this.coast = coastFrom(velocity, options);
    this.run();
  }

  /**
   * Flies on by an amount about an anchor, easing there; asked again in flight, the amounts add
   * up. With no time to take, or less motion asked for, it is there at once.
   *
   * @param from - The camera's zoom now, in the amount it counts in.
   * @param by - How much further to go.
   * @param within - Brings where it is going inside the camera's limits.
   */
  fly(
    from: number,
    by: number,
    anchor: Point,
    smoothMs: number,
    within: (amount: number) => number
  ): void {
    if (!this.isFlying) {
      this.flown = damped(from);
      this.target = from;
    }
    this.target = within(this.target + by);
    this.anchor = anchor;
    this.smoothMs = smoothMs;
    if (smoothMs <= 0 || this.clock.isMotionReduced?.() === true) {
      this.isFlying = false;
      this.moved.advance(this.target - this.flown.value, anchor);
      return;
    }
    this.isFlying = true;
    this.run();
  }

  private run(): void {
    if (this.isAsked || !this.isMoving) {
      return;
    }
    this.isAsked = true;
    this.clock.frame(this.step);
  }

  private readonly step = (time: number): void => {
    this.isAsked = false;
    const elapsed = this.steppedAt === undefined ? 0 : Math.max(0, time - this.steppedAt);
    this.steppedAt = this.isMoving ? time : undefined;
    if (this.coast !== undefined) {
      const next = coasted(this.coast, elapsed);
      this.coast = next.coast;
      this.moved.pan(next.by.x, next.by.y);
    }
    if (this.isFlying) {
      const next = dampedToward(this.flown, this.target, this.smoothMs, elapsed);
      const by = next.value - this.flown.value;
      this.flown = next;
      this.isFlying = next.value !== this.target;
      this.moved.advance(by, this.anchor);
    }
    if (this.isMoving) {
      this.run();
    } else {
      this.steppedAt = undefined;
    }
  };
}
