import { describe, expect, test } from "bun:test";

import type { HomeGroup } from "../../../src/utils/home/picks.js";
import { startingPicks, withPick } from "../../../src/utils/home/picks.js";
import {
  areAtRest,
  glided,
  settled,
  turned,
  turnedByStep,
  turnedToPick,
  wheelsAt,
  wheelsFor,
} from "../../../src/utils/home/wheels.js";
import { docsOnly, full, groupsOf, WHEEL_COUNTS } from "./fixtures.js";

/** What is picked and where the wheels are, as a page starts. */
function starting(groups: readonly HomeGroup[]) {
  const picks = startingPicks(groups);
  return { picks, wheels: wheelsAt(picks) };
}

describe("the wheels as a page starts", () => {
  test("rest on what is picked", () => {
    const groups = groupsOf(12);
    const picks = withPick(
      groups,
      withPick(groups, startingPicks(groups), "package", 5),
      "page",
      2
    );
    const wheels = wheelsAt(picks);
    expect(wheels).toEqual({ package: { shown: 5, target: 5 }, page: { shown: 2, target: 2 } });
    expect(areAtRest(wheels)).toBe(true);
  });

  test("rest at their first place where nothing is picked", () => {
    expect(wheelsAt(startingPicks([{ packages: [] }]))).toEqual({
      package: { shown: 0, target: 0 },
      page: { shown: 0, target: 0 },
    });
  });
});

describe("turning a wheel", () => {
  for (const count of WHEEL_COUNTS.filter((each) => each > 1)) {
    test(`goes through all ${count} packages a step at a time and comes round to the first`, () => {
      const groups = groupsOf(count);
      let now = starting(groups);
      for (let at = 1; at <= count; at += 1) {
        now = turnedByStep(groups, now.picks, now.wheels, "package", 1);
        expect(now.picks.package).toBe(at % count);
        expect(now.wheels.package.target).toBe(at);
      }
    });

    test(`steps back from the first of ${count} packages to the last`, () => {
      const groups = groupsOf(count);
      const { picks, wheels } = starting(groups);
      const back = turnedByStep(groups, picks, wheels, "package", -1);
      expect(back.picks.package).toBe(count - 1);
      expect(back.wheels.package.target).toBe(-1);
    });

    test(`picks the nearest of ${count} packages as a scroll passes between them`, () => {
      const groups = groupsOf(count);
      const { picks, wheels } = starting(groups);
      const under = turned(groups, picks, wheels, "package", 0.4);
      expect(under.picks.package).toBe(0);
      const over = turned(groups, under.picks, under.wheels, "package", 0.2);
      expect(over.picks.package).toBe(1);
      expect(over.wheels.package.target).toBeCloseTo(0.6);
    });
  }

  test("leaves what the wheel shows where it was, to glide after", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const next = turned(groups, picks, wheels, "package", 2);
    expect(next.wheels.package).toEqual({ shown: 0, target: 2 });
    expect(areAtRest(next.wheels)).toBe(false);
  });

  test("does not turn a wheel of one item, or of none", () => {
    const one = groupsOf(1);
    const { picks, wheels } = starting(one);
    expect(turned(one, picks, wheels, "package", 3)).toEqual({ picks, wheels });
    expect(turnedByStep(one, picks, wheels, "package", 1)).toEqual({ picks, wheels });
    const none = [{ packages: [] }];
    const empty = starting(none);
    expect(turned(none, empty.picks, empty.wheels, "package", 1)).toEqual(empty);
    expect(turned(none, empty.picks, empty.wheels, "page", 1)).toEqual(empty);
  });

  test("starts the page wheel again when the package wheel picks another package", () => {
    const groups = groupsOf(4);
    const { picks, wheels } = starting(groups);
    const onPage = turnedByStep(groups, picks, wheels, "page", 1);
    expect(onPage.picks.page).toBe(1);
    const next = turnedByStep(groups, onPage.picks, onPage.wheels, "package", 1);
    expect(next.picks).toEqual({ group: 0, package: 1, section: "examples", page: 0 });
    expect(next.wheels.page).toEqual({ shown: 0, target: 0 });
  });

  test("leaves the page wheel turning while the package wheel has not picked another", () => {
    const groups = groupsOf(4);
    const { picks, wheels } = starting(groups);
    const onPage = turned(groups, picks, wheels, "page", 1);
    const next = turned(groups, onPage.picks, onPage.wheels, "package", 0.2);
    expect(next.wheels.page).toEqual({ shown: 0, target: 1 });
  });

  test("turns the pages of the picked section, and wraps them", () => {
    const groups = [{ packages: [full(3, 2)] }];
    const { picks, wheels } = starting(groups);
    const back = turnedByStep(groups, picks, wheels, "page", -1);
    expect(back.picks.page).toBe(2);
  });
});

describe("picking an item", () => {
  test("turns a wheel the way the item shows: up for one below, down for one above", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const below = turnedToPick(groups, picks, wheels, "package", 2);
    expect(below.picks.package).toBe(2);
    expect(below.wheels.package.target).toBe(2);
    const above = turnedToPick(groups, picks, wheels, "package", 11);
    expect(above.picks.package).toBe(11);
    expect(above.wheels.package.target).toBe(-1);
  });

  test("brings the other of two up from below", () => {
    const groups = groupsOf(2);
    const { picks, wheels } = starting(groups);
    const other = turnedToPick(groups, picks, wheels, "package", 1);
    expect(other.wheels.package.target).toBe(1);
    const first = turnedToPick(groups, other.picks, other.wheels, "package", 0);
    expect(first.picks.package).toBe(0);
    expect(first.wheels.package.target).toBe(2);
  });

  test("lands on the item from a wheel caught between two", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const between = turned(groups, picks, wheels, "package", 0.3);
    const there = turnedToPick(groups, between.picks, between.wheels, "package", 3);
    expect(there.wheels.package.target).toBeCloseTo(3);
    expect(there.picks.package).toBe(3);
  });

  test("rests both wheels on their first items when the group changes", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const deep = turnedToPick(groups, picks, wheels, "package", 5);
    const internal = turnedToPick(groups, deep.picks, deep.wheels, "group", 1);
    expect(internal.picks.group).toBe(1);
    expect(internal.wheels).toEqual(wheelsAt(internal.picks));
  });

  test("rests the page wheel on the first page when the section changes, the package wheel as it was", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const deep = turnedToPick(groups, picks, wheels, "page", 2);
    const docs = turnedToPick(groups, deep.picks, deep.wheels, "section", "docs");
    expect(docs.picks.page).toBe(0);
    expect(docs.wheels.page).toEqual({ shown: 0, target: 0 });
    expect(docs.wheels.package).toEqual(wheels.package);
  });

  test("refuses an item its level does not hold", () => {
    const groups = groupsOf(4);
    const { picks, wheels } = starting(groups);
    expect(() => turnedToPick(groups, picks, wheels, "package", 4)).toThrow(RangeError);
    expect(() => turnedToPick(groups, picks, wheels, "page", -1)).toThrow(RangeError);
    expect(() => turnedToPick(groups, picks, wheels, "group", 2)).toThrow(RangeError);
    const one = groupsOf(1);
    const alone = starting(one);
    expect(() => turnedToPick(one, alone.picks, alone.wheels, "package", 1)).toThrow(RangeError);
  });
});

describe("stepping a pair", () => {
  test("moves between Examples and Docs, and stops at each", () => {
    const groups = groupsOf(4);
    const { picks, wheels } = starting(groups);
    const docs = turnedByStep(groups, picks, wheels, "section", 1);
    expect(docs.picks.section).toBe("docs");
    expect(turnedByStep(groups, docs.picks, docs.wheels, "section", 1)).toEqual(docs);
  });

  test("moves between the two groups, the wheels at rest on the new one's picks", () => {
    const groups = groupsOf(4);
    const { picks, wheels } = starting(groups);
    const turnedOn = turnedByStep(groups, picks, wheels, "package", 1);
    const internal = turnedByStep(groups, turnedOn.picks, turnedOn.wheels, "group", 1);
    expect(internal.picks.group).toBe(1);
    expect(internal.wheels).toEqual(wheelsAt(internal.picks));
  });
});

describe("the wheels after a pick made some other way", () => {
  test("go the short way round to a pick that moved in the same list", () => {
    const groups = groupsOf(12);
    const before = startingPicks(groups);
    const after = withPick(groups, before, "package", 10);
    expect(wheelsFor(groups, before, after, wheelsAt(before)).package).toEqual({
      shown: 0,
      target: -2,
    });
  });

  test("stay as they are when nothing they show has changed", () => {
    const groups = [{ packages: [full(), docsOnly(2)] }];
    const picks = startingPicks(groups);
    const wheels = wheelsAt(picks);
    expect(wheelsFor(groups, picks, picks, wheels)).toEqual(wheels);
  });
});

describe("a scroll that has stopped", () => {
  test("settles each wheel on the item it is nearest", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const between = turned(groups, picks, wheels, "package", 2.6);
    const rested = settled(between.wheels);
    expect(rested.package.target).toBe(3);
    expect(between.picks.package).toBe(3);
    expect(rested.package.shown).toBe(0);
  });
});

describe("the wheels gliding", () => {
  test("come to rest on where they are going", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    let now = turned(groups, picks, wheels, "package", 3).wheels;
    for (let at = 0; at < 200 && !areAtRest(now); at += 1) {
      now = glided(now, 16);
    }
    expect(now.package).toEqual({ shown: 3, target: 3 });
  });

  test("are there at once given for ever, as when less motion is asked for", () => {
    const groups = groupsOf(12);
    const { picks, wheels } = starting(groups);
    const next = glided(turned(groups, picks, wheels, "package", 3).wheels, Infinity);
    expect(areAtRest(next)).toBe(true);
    expect(next.package.shown).toBe(3);
  });
});
