import type { HomeGroup, HomePackage } from "../../../src/utils/home/picks.js";

/** A package with examples and docs pages. */
export function full(examples = 3, docs = 2): HomePackage {
  return {
    sections: [
      { kind: "examples", pages: examples },
      { kind: "docs", pages: docs },
    ],
  };
}

/** A package with docs pages and no examples. */
export function docsOnly(docs = 1): HomePackage {
  return { sections: [{ kind: "docs", pages: docs }] };
}

/** Two groups: so many public packages, and three internal ones. */
export function groupsOf(count: number): HomeGroup[] {
  return [
    { packages: Array.from({ length: count }, () => full()) },
    { packages: [full(1, 1), full(1, 1), full(1, 1)] },
  ];
}

/** The counts of packages every layout test runs with. */
export const COUNTS = [1, 4, 12, 24];

/** How many items every wheel test runs with: each of the small wheels, a full one, and long ones. */
export const WHEEL_COUNTS = [1, 2, 3, 4, 5, 12, 24];
