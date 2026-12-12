/**
 * ─ Critically damped smoothing ─
 *
 * A value chasing a target the way a well-tuned spring does: quick at
 * first, slowing into the target, never past it, and with its speed as
 * unbroken as its value, so a new target never kinks the motion. It is
 * stable at any gap between frames, so it moves the same at 60 frames a
 * second or 144. The closed form is Thomas Lowe's, from Game
 * Programming Gems 4 (2004).
 */

/** A smoothed value, and how fast it is moving, in its units a millisecond. */
export interface Damped {
  readonly value: number;
  readonly velocity: number;
}

// Closer than this to its target, and slower than this over its smoothing time, a value has arrived.
const ARRIVED = 1e-3;

/** A value at rest. */
export function damped(value = 0): Damped {
  return { value, velocity: 0 };
}

/**
 * A smoothed value a while later, nearer its target; once it has arrived it is exactly the
 * target and at rest, so a settled value asks for no further frame.
 *
 * @param smoothMs - About how long it takes to arrive, in milliseconds; at 0 it is there at once.
 * @param elapsed - How long since the value was as given, in milliseconds.
 */
export function dampedToward(
  state: Damped,
  target: number,
  smoothMs: number,
  elapsed: number
): Damped {
  if (smoothMs <= 0 || !Number.isFinite(elapsed)) {
    return damped(target);
  }
  const omega = 2 / smoothMs;
  const x = omega * elapsed;
  // Lowe's polynomial in place of e to the minus x: close at a frame's step, and stable at any.
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = state.value - target;
  const push = (state.velocity + omega * change) * elapsed;
  const next = {
    value: target + (change + push) * decay,
    velocity: (state.velocity - omega * push) * decay,
  };
  return hasArrived(next, target, smoothMs) ? damped(target) : next;
}

/** Whether a smoothed value is at its target and no longer moving enough to see. */
export function hasArrived(state: Damped, target: number, smoothMs: number): boolean {
  return (
    Math.abs(state.value - target) < ARRIVED &&
    Math.abs(state.velocity) * Math.max(smoothMs, 1) < ARRIVED
  );
}
