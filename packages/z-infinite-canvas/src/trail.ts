/**
 * ─ A pointer's trail ─
 *
 * The last places of one drag and when it was at each, kept in a ring
 * so a drag allocates nothing, and the speed it was moving at when let
 * go. The speed is measured over the drag's last moment rather than its
 * last event, since one event's step is noisy; and it is nothing when
 * the pointer had stopped before the release, so a drag held still and
 * let go does not drift.
 */

import type { Point } from "./geometry.js";

/** How a trail measures a drag's speed at its release. */
export interface TrailOptions {
  /**
   * How much of the drag's end the speed is measured over, in milliseconds.
   *
   * @default 80
   */
  readonly windowMs?: number;
  /**
   * How long a pointer may be still before the release and still be moving, in milliseconds;
   * past it the drag had stopped, and its speed is nothing.
   *
   * @default 50
   */
  readonly stillMs?: number;
}

// Enough places for the window at any rate a screen reports a pointer at.
const SAMPLES = 16;

/** The last places of one drag, with their times. */
export class PointerTrail {
  private readonly times = new Float64Array(SAMPLES);
  private readonly xs = new Float64Array(SAMPLES);
  private readonly ys = new Float64Array(SAMPLES);
  private readonly windowMs: number;
  private readonly stillMs: number;
  private count = 0;
  private next = 0;

  constructor(options: TrailOptions = {}) {
    this.windowMs = options.windowMs ?? 80;
    this.stillMs = options.stillMs ?? 50;
  }

  /** Forgets the drag before, for a new one. */
  clear(): void {
    this.count = 0;
    this.next = 0;
  }

  /**
   * Notes where the pointer was at a time.
   *
   * @param time - In milliseconds, on any clock that only goes forward, such as an event's `timeStamp`.
   */
  add(time: number, x: number, y: number): void {
    this.times[this.next] = time;
    this.xs[this.next] = x;
    this.ys[this.next] = y;
    this.next = (this.next + 1) % SAMPLES;
    this.count = Math.min(SAMPLES, this.count + 1);
  }

  /**
   * How fast the pointer was moving at a release, in pixels a millisecond each way; nothing if
   * it had stopped, or the trail holds fewer than two places.
   *
   * @param time - When it was let go, on the same clock as the places noted.
   */
  velocityAt(time: number): Point {
    if (this.count < 2) {
      return { x: 0, y: 0 };
    }
    const last = (this.next - 1 + SAMPLES) % SAMPLES;
    const lastTime = this.times[last] ?? 0;
    if (time - lastTime > this.stillMs) {
      return { x: 0, y: 0 };
    }
    // Back to the oldest place still inside the window.
    let first = last;
    for (let back = 1; back < this.count; back += 1) {
      const at = (last - back + SAMPLES) % SAMPLES;
      if (lastTime - (this.times[at] ?? 0) > this.windowMs) {
        break;
      }
      first = at;
    }
    const span = lastTime - (this.times[first] ?? 0);
    if (span <= 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((this.xs[last] ?? 0) - (this.xs[first] ?? 0)) / span,
      y: ((this.ys[last] ?? 0) - (this.ys[first] ?? 0)) / span,
    };
  }
}
