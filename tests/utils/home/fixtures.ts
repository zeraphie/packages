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
