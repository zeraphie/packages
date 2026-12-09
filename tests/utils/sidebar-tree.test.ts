import { describe, expect, test } from "bun:test";

import {
  DOCS,
  EXAMPLES,
  type SidebarPackage,
  type SidebarTree,
  sidebarTree,
} from "../../src/utils/sidebar-tree.js";

const READER = {
  name: "z-internal-api-reader",
  folder: "api-reader",
  examples: [],
  isPrivate: true,
};
const KNOBS = { name: "z-internal-knobs", folder: "knobs", examples: ["plain"], isPrivate: true };
const TURNER = {
  name: "z-page-turner",
  folder: "z-page-turner",
  examples: ["plain", "lit", "react"],
  isPrivate: false,
};
const SHELF = { name: "z-shelf", folder: "z-shelf", examples: ["plain"], isPrivate: false };
const PACKAGES = [KNOBS, TURNER];
const TURNER_DOCS = new Map([
  [
    "z-page-turner",
    [
      { folder: "z-page-turner", slug: "config", label: "Config", order: 1 },
      { folder: "z-page-turner", slug: "events", label: "Events", order: 3 },
    ],
  ],
]);

/** Every package of a tree, public then internal, as the sidebar lists them. */
function allOf(tree: SidebarTree): SidebarPackage[] {
  return [...tree.packages, ...(tree.internal?.packages ?? [])];
}

describe("sidebarTree", () => {
  test("lists the public packages first, in the order they are given", () => {
    const tree = sidebarTree([KNOBS, TURNER, READER, SHELF]);
    expect(tree.packages.map((found) => found.name)).toEqual(["z-page-turner", "z-shelf"]);
  });

  test("groups the internal packages after them, in the order they are given", () => {
    const tree = sidebarTree([KNOBS, TURNER, READER, SHELF]);
    expect(tree.internal?.packages.map((found) => found.name)).toEqual([
      "z-internal-knobs",
      "z-internal-api-reader",
    ]);
  });

  test("has no internal group when no package is internal", () => {
    expect(sidebarTree([TURNER, SHELF]).internal).toBeUndefined();
  });

  test("shuts the internal group off an internal package's pages", () => {
    expect(sidebarTree(PACKAGES).internal?.isOpen).toBe(false);
    expect(
      sidebarTree(PACKAGES, { folder: "z-page-turner", example: "lit" }).internal?.isOpen
    ).toBe(false);
  });

  test("opens the internal group on an internal package's page", () => {
    const tree = sidebarTree([READER, KNOBS, TURNER], { folder: "knobs", example: "plain" });
    expect(tree.internal?.isOpen).toBe(true);
    expect(tree.internal?.packages.map((found) => found.isOpen)).toEqual([false, true]);
  });

  test("opens only the page's own package", () => {
    const tree = sidebarTree(PACKAGES, { folder: "z-page-turner", example: "lit" });
    expect(allOf(tree).map((found) => [found.name, found.isOpen])).toEqual([
      ["z-page-turner", true],
      ["z-internal-knobs", false],
    ]);
  });

  test("puts a package's examples under Examples, in its order", () => {
    const [turner] = sidebarTree(PACKAGES).packages;
    expect(turner?.groups.map((group) => group.label)).toEqual([EXAMPLES]);
    expect(turner?.groups[0]?.rows.map((row) => row.path)).toEqual([
      "/z-page-turner/plain/",
      "/z-page-turner/lit/",
      "/z-page-turner/react/",
    ]);
  });

  test("marks only the page's own example current, in its own package", () => {
    const tree = sidebarTree(PACKAGES, { folder: "z-page-turner", example: "plain" });
    const current = allOf(tree).flatMap((found) =>
      found.groups.flatMap((group) => group.rows.filter((row) => row.isCurrent))
    );
    expect(current.map((row) => row.path)).toEqual(["/z-page-turner/plain/"]);
  });

  test("opens nothing and marks nothing off an example page", () => {
    const tree = allOf(sidebarTree(PACKAGES));
    expect(tree.some((found) => found.isOpen)).toBe(false);
    expect(tree.some((found) => found.groups.some((g) => g.rows.some((r) => r.isCurrent)))).toBe(
      false
    );
  });

  test("leaves out a group with no rows", () => {
    expect(sidebarTree([{ ...TURNER, examples: [] }]).packages[0]?.groups).toEqual([]);
  });

  test("puts a package's docs pages under Docs, after its examples", () => {
    const tree = sidebarTree(PACKAGES, undefined, TURNER_DOCS);
    const [turner] = tree.packages;
    expect(turner?.groups.map((group) => group.label)).toEqual([EXAMPLES, DOCS]);
    expect(turner?.groups[1]?.rows.map((row) => [row.label, row.path])).toEqual([
      ["Config", "/z-page-turner/docs/config/"],
      ["Events", "/z-page-turner/docs/events/"],
    ]);
    expect(tree.internal?.packages[0]?.groups.map((group) => group.label)).toEqual([EXAMPLES]);
  });

  test("marks only the docs page shown current, with its package open", () => {
    const tree = sidebarTree(PACKAGES, { folder: "z-page-turner", page: "events" }, TURNER_DOCS);
    const current = allOf(tree).flatMap((found) =>
      found.groups.flatMap((group) => group.rows.filter((row) => row.isCurrent))
    );
    expect(current.map((row) => row.path)).toEqual(["/z-page-turner/docs/events/"]);
    expect(allOf(tree).map((found) => found.isOpen)).toEqual([true, false]);
  });
});
