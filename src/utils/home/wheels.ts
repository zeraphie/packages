/**
 * ─ The home page's two wheels, turning ─
 *
 * Each wheel has a turn it is going to and a turn it shows, which
 * follows the first so the wheel glides. What is picked is whatever the
 * wheel is going to, so turning a wheel picks, and picking turns it. A
 * wheel whose list changes, such as the pages when the package does,
 * starts again at its pick.
 */

import { isWheelLevel, type Level, WHEEL_LEVELS, type WheelLevel } from "./levels.js";
import { type HomeGroup, movedPick, type Picks, wheelCount, withPick } from "./picks.js";
import type { Section } from "./sections.js";
import { eased, pickedAt, rowsAway } from "./turn.js";

/** One wheel: the turn it shows, and the turn it is going to. */
export interface Wheel {
  readonly shown: number;
  readonly target: number;
}

/** The home page's two wheels. */
export type Wheels = Readonly<Record<WheelLevel, Wheel>>;

/** The picks and the wheels together, after a wheel has turned. */
export interface Turned {
  readonly picks: Picks;
  readonly wheels: Wheels;
}

/** The wheels at rest on what is picked. */
export function wheelsAt(picks: Picks): Wheels {
  return { package: resting(picks.package), page: resting(picks.page) };
}

/**
 * The wheels after a pick made some other way than by turning them: a wheel whose list changed
 * rests on its new pick, and one whose pick moved goes to it the short way round.
 */
export function wheelsFor(
  groups: readonly HomeGroup[],
  before: Picks,
  after: Picks,
  wheels: Wheels
): Wheels {
  const next = { ...wheels };
  for (const level of WHEEL_LEVELS) {
    const count = wheelCount(groups, after, level);
    const index = after[level] ?? 0;
    const wheel = wheels[level];
    if (!hasSameList(before, after, level)) {
      next[level] = resting(index);
    } else if (count > 0 && pickedAt(wheel.target, count) !== index) {
      next[level] = { ...wheel, target: wheel.target + rowsAway(index, wheel.target, count) };
    }
  }
  return next;
}

/**
 * A wheel turned by some rows, and what that picks: the item it is now going to. A wheel with
 * one item or none does not turn.
 *
 * @param rows - How far to turn it: more than 0 brings later items up to the centre row.
 */
export function turned(
  groups: readonly HomeGroup[],
  picks: Picks,
  wheels: Wheels,
  level: WheelLevel,
  rows: number
): Turned {
  const count = wheelCount(groups, picks, level);
  if (count <= 1) {
    return { picks, wheels };
  }
  const target = wheels[level].target + rows;
  const index = pickedAt(target, count);
  const next = index === picks[level] ? picks : withPick(groups, picks, level, index);
  const moved = { ...wheels, [level]: { shown: wheels[level].shown, target } };
  return { picks: next, wheels: wheelsFor(groups, picks, next, moved) };
}

/**
 * The picks and the wheels with an item picked at any level. A wheel turns to bring its item to
 * the centre row from where that item shows now; a pair's pick leaves the wheels after it at
 * rest on theirs.
 *
 * @param value - The item picked: a section for the section level, or else its place from 0.
 * @throws {RangeError} When the level before holds no such item.
 */
export function turnedToPick(
  groups: readonly HomeGroup[],
  picks: Picks,
  wheels: Wheels,
  level: Level,
  value: number | Section
): Turned {
  const count = isWheelLevel(level) ? wheelCount(groups, picks, level) : 0;
  if (!isWheelLevel(level) || typeof value !== "number" || count <= 1) {
    const next = withPick(groups, picks, level, value);
    return { picks: next, wheels: wheelsFor(groups, picks, next, wheels) };
  }
  if (!Number.isInteger(value) || value < 0 || value >= count) {
    throw new RangeError(
      `The ${level} wheel was asked to turn to item ${value}, where it holds items 0 to ${count - 1}.`
    );
  }
  return turned(groups, picks, wheels, level, rowsAway(value, wheels[level].target, count));
}

/**
 * The picks and the wheels with a level's pick moved on by one. A wheel turns on by a whole
 * item from the one it is going to, and wraps past either end; a pair stops at each of its two.
 *
 * @param by - -1 for the item before, 1 for the one after.
 */
export function turnedByStep(
  groups: readonly HomeGroup[],
  picks: Picks,
  wheels: Wheels,
  level: Level,
  by: -1 | 1
): Turned {
  if (!isWheelLevel(level)) {
    const next = movedPick(groups, picks, level, by);
    return { picks: next, wheels: wheelsFor(groups, picks, next, wheels) };
  }
  const { target } = wheels[level];
  return turned(groups, picks, wheels, level, Math.round(target) + by - target);
}

/** The wheels going to the item each is nearest, as when a scroll has stopped between two. */
export function settled(wheels: Wheels): Wheels {
  return {
    package: { ...wheels.package, target: Math.round(wheels.package.target) },
    page: { ...wheels.page, target: Math.round(wheels.page.target) },
  };
}

/**
 * The wheels a while later, each nearer the turn it is going to.
 *
 * @param elapsed - How long since they were as given, in milliseconds; Infinity puts them there.
 */
export function glided(wheels: Wheels, elapsed: number): Wheels {
  return {
    package: {
      ...wheels.package,
      shown: eased(wheels.package.shown, wheels.package.target, elapsed),
    },
    page: { ...wheels.page, shown: eased(wheels.page.shown, wheels.page.target, elapsed) },
  };
}

/** Whether both wheels show the turn they are going to. */
export function areAtRest(wheels: Wheels): boolean {
  return WHEEL_LEVELS.every((level) => wheels[level].shown === wheels[level].target);
}

function resting(index: number | undefined): Wheel {
  return { shown: index ?? 0, target: index ?? 0 };
}

// A wheel's list is the picked group's packages, or the picked section's pages.
function hasSameList(before: Picks, after: Picks, level: WheelLevel): boolean {
  const isSameGroup = before.group === after.group;
  if (level === "package") {
    return isSameGroup;
  }
  return isSameGroup && before.package === after.package && before.section === after.section;
}
