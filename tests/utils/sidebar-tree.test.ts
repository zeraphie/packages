import { describe, expect, test } from "bun:test";

import { GETTING_STARTED, sidebarTree } from "../../src/utils/sidebar-tree.js";

const KNOBS = { name: "z-internal-knobs", folder: "knobs", examples: ["plain"], isPrivate: true };
const TURNER = {
  name: "z-page-turner",
  folder: "z-page-turner",
  examples: ["plain", "lit", "react"],
  isPrivate: false,
};
const PACKAGES = [KNOBS, TURNER];

describe("sidebarTree", () => {
  test("holds every package in the order it is given, with its internal mark", () => {
    expect(sidebarTree(PACKAGES).map(({ name, isPrivate }) => [name, isPrivate])).toEqual([
      ["z-internal-knobs", true],
      ["z-page-turner", false],
    ]);
  });

  test("opens only the page's own package", () => {
    const tree = sidebarTree(PACKAGES, { folder: "z-page-turner", example: "lit" });
    expect(tree.map((found) => found.isOpen)).toEqual([false, true]);
  });

  test("puts a package's examples under Getting started, in its order", () => {
    const [, turner] = sidebarTree(PACKAGES);
    expect(turner?.groups.map((group) => group.label)).toEqual([GETTING_STARTED]);
    expect(turner?.groups[0]?.rows.map((row) => row.path)).toEqual([
      "/z-page-turner/plain/",
      "/z-page-turner/lit/",
      "/z-page-turner/react/",
    ]);
  });

  test("marks only the page's own example current, in its own package", () => {
    const tree = sidebarTree(PACKAGES, { folder: "z-page-turner", example: "plain" });
    const current = tree.flatMap((found) =>
      found.groups.flatMap((group) => group.rows.filter((row) => row.isCurrent))
    );
    expect(current.map((row) => row.path)).toEqual(["/z-page-turner/plain/"]);
  });

  test("opens nothing and marks nothing off an example page", () => {
    const tree = sidebarTree(PACKAGES);
    expect(tree.some((found) => found.isOpen)).toBe(false);
    expect(tree.some((found) => found.groups.some((g) => g.rows.some((r) => r.isCurrent)))).toBe(
      false
    );
  });

  test("leaves out a group with no rows", () => {
    expect(sidebarTree([{ ...KNOBS, examples: [] }])[0]?.groups).toEqual([]);
  });
});
