import { describe, expect, test } from "bun:test";

import { damped, dampedToward, hasArrived, type Damped } from "../src/damp.js";

/** A value run toward a target in steps of a frame, with every value it passed through. */
function run(start: Damped, target: number, smoothMs: number, stepMs: number, steps: number) {
  const values: number[] = [];
  let state = start;
  for (let at = 0; at < steps; at += 1) {
    state = dampedToward(state, target, smoothMs, stepMs);
    values.push(state.value);
  }
  return { state, values };
}

describe("a value chasing its target", () => {
  test("gets nearer every frame and never goes past, from rest", () => {
    const { values } = run(damped(0), 100, 200, 16, 60);
    let last = 0;
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(last);
      expect(value).toBeLessThanOrEqual(100);
      last = value;
    }
  });

  test("arrives exactly, at rest, and then stays", () => {
    const { state } = run(damped(0), 100, 200, 16, 200);
    expect(state).toEqual({ value: 100, velocity: 0 });
    expect(dampedToward(state, 100, 200, 16)).toEqual(state);
    expect(hasArrived(state, 100, 200)).toBe(true);
  });

  test("covers most of the way in about its smoothing time", () => {
    const { state } = run(damped(0), 100, 200, 10, 20);
    expect(state.value).toBeGreaterThan(55);
    expect(state.value).toBeLessThan(100);
  });

  test("moves the same whether its frames are short or long", () => {
    const fine = run(damped(0), 100, 200, 4, 50).state.value;
    const coarse = run(damped(0), 100, 200, 20, 10).state.value;
    expect(Math.abs(fine - coarse)).toBeLessThan(2);
  });

  test("stays stable across one very long frame", () => {
    const state = dampedToward(damped(0), 100, 200, 5000);
    expect(state.value).toBeGreaterThan(90);
    expect(state.value).toBeLessThanOrEqual(100);
  });

  test("turns toward a new target without a jump in its speed", () => {
    const half = run(damped(0), 100, 200, 16, 5).state;
    const turned = dampedToward(half, -100, 200, 1);
    expect(Math.abs(turned.velocity - half.velocity)).toBeLessThan(0.05);
  });

  test("is there at once with no smoothing time, or given for ever", () => {
    expect(dampedToward(damped(0), 7, 0, 16)).toEqual({ value: 7, velocity: 0 });
    expect(dampedToward(damped(0), 7, 200, Infinity)).toEqual({ value: 7, velocity: 0 });
  });

  test("has not arrived while it is still moving through its target", () => {
    expect(hasArrived({ value: 100, velocity: 1 }, 100, 200)).toBe(false);
  });
});
