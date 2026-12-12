import { describe, expect, test } from "bun:test";

import { PointerTrail } from "../src/trail.js";

describe("a drag's speed at let go", () => {
  test("is the distance over the time, across the drag's last moment", () => {
    const trail = new PointerTrail();
    for (let at = 0; at <= 5; at += 1) {
      trail.add(at * 10, at * 20, at * -5);
    }
    const speed = trail.velocityAt(50);
    expect(speed.x).toBeCloseTo(2);
    expect(speed.y).toBeCloseTo(-0.5);
  });

  test("leaves out what happened before its window", () => {
    const trail = new PointerTrail();
    trail.add(0, 0, 0);
    trail.add(500, 1000, 0);
    trail.add(520, 1010, 0);
    trail.add(540, 1020, 0);
    expect(trail.velocityAt(540).x).toBeCloseTo(0.5);
  });

  test("is nothing when the pointer had stopped before it was let go", () => {
    const trail = new PointerTrail();
    trail.add(0, 0, 0);
    trail.add(10, 50, 0);
    expect(trail.velocityAt(70)).toEqual({ x: 0, y: 0 });
    expect(trail.velocityAt(55).x).toBeCloseTo(5);
  });

  test("is nothing with fewer than two places, or with no time between them", () => {
    const trail = new PointerTrail();
    expect(trail.velocityAt(0)).toEqual({ x: 0, y: 0 });
    trail.add(10, 5, 5);
    expect(trail.velocityAt(10)).toEqual({ x: 0, y: 0 });
    trail.add(10, 50, 50);
    expect(trail.velocityAt(10)).toEqual({ x: 0, y: 0 });
  });

  test("keeps only the latest places of a long drag", () => {
    const trail = new PointerTrail();
    for (let at = 0; at < 100; at += 1) {
      trail.add(at * 4, at * 8, 0);
    }
    expect(trail.velocityAt(396).x).toBeCloseTo(2);
  });

  test("forgets the drag before when it is cleared", () => {
    const trail = new PointerTrail();
    trail.add(0, 0, 0);
    trail.add(10, 100, 0);
    trail.clear();
    trail.add(20, 100, 0);
    expect(trail.velocityAt(20)).toEqual({ x: 0, y: 0 });
  });

  test("measures over the window and the stillness it is given", () => {
    const trail = new PointerTrail({ windowMs: 100, stillMs: 200 });
    trail.add(0, 0, 0);
    trail.add(90, 90, 0);
    trail.add(100, 300, 0);
    expect(trail.velocityAt(250).x).toBeCloseTo(3);
    expect(trail.velocityAt(301)).toEqual({ x: 0, y: 0 });
  });
});
