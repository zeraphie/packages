import { describe, expect, test } from "bun:test";

import { docLinks, docPagesByFolder } from "../../../src/utils/docs/links.js";

const PAGES = [
  { folder: "lamp", slug: "events", label: "Events", order: 3 },
  { folder: "torch", slug: "beam", label: "Beam", order: 1 },
  { folder: "lamp", slug: "config", label: "Config", order: 1 },
  { folder: "lamp", slug: "about", label: "About", order: 1 },
];

describe("docPagesByFolder", () => {
  test("groups the pages by package, each package's by order and then label", () => {
    const byFolder = docPagesByFolder(PAGES);
    expect([...byFolder.keys()].sort()).toEqual(["lamp", "torch"]);
    expect(byFolder.get("lamp")?.map((page) => page.slug)).toEqual(["about", "config", "events"]);
  });
});

describe("docLinks", () => {
  test("links each page under its package's docs, the one shown marked current", () => {
    const lamp = docPagesByFolder(PAGES).get("lamp") ?? [];
    expect(docLinks(lamp, "config")).toEqual([
      { label: "About", path: "/lamp/docs/about/", isCurrent: false },
      { label: "Config", path: "/lamp/docs/config/", isCurrent: true },
      { label: "Events", path: "/lamp/docs/events/", isCurrent: false },
    ]);
  });
});
