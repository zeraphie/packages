/**
 * ─ Carrying on ─
 *
 * A canvas let go while it is moving carries on and slows to a stop.
 * It slows one of two ways: as a spring, quick to shed its speed and
 * easing into rest, or by friction, losing the same share of its speed
 * each moment. A coast is counted in screen pixels, so it moves a
 * camera of either kind by panning it; it is pure, a coast and a time
 * giving the next coast and how far the canvas moved.
 */

import { dampedToward, type Damped } from "./damp.js";
import type { Point } from "./geometry.js";

/** A coast that slows as a spring does. */
export interface SpringCoast {
  readonly slowing: "spring";
  /**
   * About how long the coast takes to slow to a stop, in milliseconds.
   *
   * @default 550
   */
  readonly smoothMs?: number;
  /**
   * The least speed at let go that carries on, in pixels a millisecond; slower is a stop.
   *
   * @default 0.05
   */
  readonly leastSpeed?: number;
}

/** A coast that slows by friction. */
export interface FrictionCoast {
  readonly slowing: "friction";
  /**
   * The share of its speed the coast keeps each sixtieth of a second, more than 0 and less than 1.
   *
   * @default 0.98
   */
  readonly friction?: number;
  /**
   * The speed under which the coast has stopped, in pixels a millisecond.
   *
   * @default 0.002
   */
  readonly restSpeed?: number;
  /**
   * The least speed at let go that carries on, in pixels a millisecond; slower is a stop.
   *
   * @default 0.05
   */
  readonly leastSpeed?: number;
}

/** How a canvas carries on after a drag is let go. Left out altogether, it does not carry on. */
export type CoastOptions = SpringCoast | FrictionCoast;

/** A coast under way. */
export type Coast =
  | {
      readonly slowing: "spring";
      readonly smoothMs: number;
      /** How far it has gone since let go, each way, as smoothed values, and how far it will go. */
      readonly x: Damped;
      readonly y: Damped;
      readonly to: Point;
    }
  | {
      readonly slowing: "friction";
      readonly friction: number;
      readonly restSpeed: number;
      /** How fast it is going, in pixels a millisecond each way. */
      readonly velocity: Point;
    };

/** A coast a while later: what is left of it, none once it has stopped, and how far the canvas moved meanwhile. */
export interface Coasted {
  readonly coast: Coast | undefined;
  /** How far to pan, in screen pixels. */
  readonly by: Point;
}

// The gap between two frames at sixty a second, in milliseconds: what friction is counted over.
const FRAME_MS = 1000 / 60;

// The longest gap friction counts at once, so a stalled frame does not throw the canvas.
const LONGEST_STEP_MS = 64;

/**
 * The coast a drag let go at a speed starts, or none when it was let go too slowly to carry on.
 *
 * @param velocity - How fast the pointer was moving at let go, in pixels a millisecond each way.
 */
export function coastFrom(velocity: Point, options: CoastOptions): Coast | undefined {
  if (Math.hypot(velocity.x, velocity.y) < (options.leastSpeed ?? 0.05)) {
    return undefined;
  }
  if (options.slowing === "friction") {
    return {
      slowing: "friction",
      friction: options.friction ?? 0.98,
      restSpeed: options.restSpeed ?? 0.002,
      velocity,
    };
  }
  const smoothMs = options.smoothMs ?? 550;
  // A spring leaving at a speed toward that speed times half its smoothing time slows exactly as
  // an exponential does: it never goes past, and the speed at let go carries on unbroken.
  const reach = smoothMs / 2;
  return {
    slowing: "spring",
    smoothMs,
    x: { value: 0, velocity: velocity.x },
    y: { value: 0, velocity: velocity.y },
    to: { x: velocity.x * reach, y: velocity.y * reach },
  };
}

/**
 * A coast a while later.
 *
 * @param elapsed - How long since the coast was as given, in milliseconds.
 */
export function coasted(coast: Coast, elapsed: number): Coasted {
  if (coast.slowing === "spring") {
    const x = dampedToward(coast.x, coast.to.x, coast.smoothMs, elapsed);
    const y = dampedToward(coast.y, coast.to.y, coast.smoothMs, elapsed);
    const by = { x: x.value - coast.x.value, y: y.value - coast.y.value };
    const isOver = x.value === coast.to.x && y.value === coast.to.y;
    return { coast: isOver ? undefined : { ...coast, x, y }, by };
  }
  const step = Math.min(LONGEST_STEP_MS, Math.max(0, elapsed));
  const kept = coast.friction ** (step / FRAME_MS);
  const velocity = { x: coast.velocity.x * kept, y: coast.velocity.y * kept };
  const by = { x: velocity.x * step, y: velocity.y * step };
  const isOver = Math.hypot(velocity.x, velocity.y) < coast.restSpeed;
  return { coast: isOver ? undefined : { ...coast, velocity }, by };
}
