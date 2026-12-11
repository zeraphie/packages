/**
 * ─ What is picked on the home page ─
 *
 * The home page always has a path picked through its four levels, as far
 * as the repo goes: a group, one of its packages, Examples or Docs, and
 * one of its pages. Picking at a level settles the levels after it: a new
 * group starts at its first package, a new package keeps Examples or Docs
 * where it has it, and a new section starts at its first page.
 */

import type { Level } from "./levels.js";
import { keptSection, type Section } from "./sections.js";

/** One of a package's sections as the home page holds it: which it is, and how many pages it has. */
export interface HomeSection {
  readonly kind: Section;
  readonly pages: number;
}

/** A package as the home page holds it: the sections it has, Examples before Docs. */
export interface HomePackage {
  readonly sections: readonly HomeSection[];
}

/** A group of packages as the home page holds it: Packages, or Internal. */
export interface HomeGroup {
  readonly packages: readonly HomePackage[];
}

/** What is picked at each level: a group, and each level after it where the one before has any. */
export interface Picks {
  readonly group: number;
  readonly package?: number | undefined;
  readonly section?: Section | undefined;
  readonly page?: number | undefined;
}

/** The picks a page starts with: the first group, its first package, that package's first section and its first page. */
export function startingPicks(groups: readonly HomeGroup[]): Picks {
  return settled(groups, { group: 0 });
}

/**
 * The picks with one level's changed, and the levels after it settled.
 *
 * @param value - The item picked: a section for the section level, or else its place from 0.
 * @throws {RangeError} When the level before holds no such item.
 */
export function withPick(
  groups: readonly HomeGroup[],
  picks: Picks,
  level: Level,
  value: number | Section
): Picks {
  const next = changed(picks, level, value);
  const result = settled(groups, next);
  const isHeld = level !== "group" || groups[result.group] !== undefined;
  if (!isHeld || pickAt(result, level) !== value) {
    throw new RangeError(
      `The home page was asked to pick ${level} ${value}, which the picked ${before(level)} does not hold.`
    );
  }
  return result;
}

/**
 * The picks with one level's moved to the item before or after it; unchanged at either end of
 * the level, or where the level has nothing picked.
 *
 * @param by - -1 for the item before, 1 for the one after.
 */
export function movedPick(
  groups: readonly HomeGroup[],
  picks: Picks,
  level: Level,
  by: -1 | 1
): Picks {
  const found = groups[picks.group]?.packages[picks.package ?? -1];
  if (level === "section") {
    const kinds = found?.sections.map((section) => section.kind) ?? [];
    const to = kinds[kinds.indexOf(picks.section ?? "examples") + by];
    return picks.section === undefined || to === undefined
      ? picks
      : withPick(groups, picks, level, to);
  }
  const at = pickAt(picks, level);
  const count = countAt(groups, picks, level);
  if (typeof at !== "number" || at + by < 0 || at + by >= count) {
    return picks;
  }
  return withPick(groups, picks, level, at + by);
}

/** The levels that have something picked, left to right. */
export function pickedLevels(picks: Picks): Level[] {
  const levels: Level[] = ["group", "package", "section", "page"];
  return levels.filter((level) => pickAt(picks, level) !== undefined);
}

function pickAt(picks: Picks, level: Level): number | Section | undefined {
  return picks[level];
}

function before(level: Level): string {
  const names: Record<Level, string> = {
    group: "page",
    package: "group",
    section: "package",
    page: "section",
  };
  return names[level];
}

function countAt(groups: readonly HomeGroup[], picks: Picks, level: Level): number {
  const group = groups[picks.group];
  if (level === "group") {
    return groups.length;
  }
  if (level === "package") {
    return group?.packages.length ?? 0;
  }
  const found = group?.packages[picks.package ?? -1];
  return found?.sections.find((section) => section.kind === picks.section)?.pages ?? 0;
}

// A level's pick changed drops the picks after it, but for the section, which the next package keeps.
function changed(picks: Picks, level: Level, value: number | Section): Picks {
  if (level === "group" && typeof value === "number") {
    return { group: value, section: picks.section };
  }
  if (level === "package" && typeof value === "number") {
    return { group: picks.group, package: value, section: picks.section };
  }
  if (level === "section" && typeof value !== "number") {
    return { group: picks.group, package: picks.package, section: value };
  }
  if (level === "page" && typeof value === "number") {
    return { ...picks, page: value };
  }
  throw new RangeError(`The home page was asked to pick ${level} ${value}, which is no ${level}.`);
}

// Fills each level left unpicked with its first item, and drops a pick its level no longer holds.
function settled(groups: readonly HomeGroup[], picks: Picks): Picks {
  const group = groups[picks.group];
  if (group === undefined || group.packages.length === 0) {
    return { group: picks.group };
  }
  const at = picks.package ?? 0;
  const found = group.packages[at];
  if (found === undefined) {
    return { group: picks.group };
  }
  const kinds = found.sections.map((section) => section.kind);
  const section = keptSection(picks.section, kinds) ?? kinds[0];
  const pages = found.sections.find((each) => each.kind === section)?.pages ?? 0;
  if (section === undefined || pages === 0) {
    return { group: picks.group, package: at, section };
  }
  const page = picks.page ?? 0;
  return { group: picks.group, package: at, section, page: page < pages ? page : undefined };
}
