import { describe, expect, test } from "bun:test";

import { searched, searchEntries, type SearchedPackage } from "../../src/utils/search.js";

const PACKAGES: SearchedPackage[] = [
  {
    group: "Packages",
    title: "Page Turner",
    sections: [
      {
        label: "Examples",
        links: [
          { label: "plain", path: "/z-page-turner/plain/" },
          { label: "lit", path: "/z-page-turner/lit/" },
        ],
      },
      { label: "Docs", links: [{ label: "Config", path: "/z-page-turner/docs/config/" }] },
    ],
  },
  {
    group: "Internal",
    title: "Knobs",
    sections: [
      { label: "Examples", links: [{ label: "plain", path: "/knobs/plain/" }] },
      { label: "Docs", links: [{ label: "Panel", path: "/knobs/docs/panel/" }] },
    ],
  },
  { group: "Packages", title: "Empty", sections: [] },
];
const ENTRIES = searchEntries(PACKAGES);

describe("the pages the search can find", () => {
  test("are each package, then each of its pages, with the trail that leads there", () => {
    expect(ENTRIES.slice(0, 4)).toEqual([
      { title: "Page Turner", trail: "Packages", path: "/z-page-turner/plain/" },
      { title: "plain", trail: "Packages / Page Turner / Examples", path: "/z-page-turner/plain/" },
      { title: "lit", trail: "Packages / Page Turner / Examples", path: "/z-page-turner/lit/" },
      {
        title: "Config",
        trail: "Packages / Page Turner / Docs",
        path: "/z-page-turner/docs/config/",
      },
    ]);
  });

  test("leave out a package with no page", () => {
    expect(ENTRIES.some((entry) => entry.title === "Empty")).toBe(false);
    expect(ENTRIES).toHaveLength(7);
  });
});

describe("searching", () => {
  test("finds a package, an example and a docs page by their own words", () => {
    expect(searched(ENTRIES, "knobs")[0]?.title).toBe("Knobs");
    expect(searched(ENTRIES, "lit")[0]?.path).toBe("/z-page-turner/lit/");
    expect(searched(ENTRIES, "config")[0]?.path).toBe("/z-page-turner/docs/config/");
  });

  test("asks for every word, in the title or the trail, whatever the case", () => {
    const found = searched(ENTRIES, "PLAIN knobs");
    expect(found.map((entry) => entry.path)).toEqual(["/knobs/plain/"]);
    expect(searched(ENTRIES, "plain nowhere")).toEqual([]);
  });

  test("puts a word found in a title before the same word found in a trail", () => {
    const found = searched(ENTRIES, "turner");
    expect(found[0]?.title).toBe("Page Turner");
    expect(found.slice(1).every((entry) => entry.trail.includes("Page Turner"))).toBe(true);
  });

  test("puts a title that is the words themselves first", () => {
    const entries = [
      { title: "PageTurner", trail: "Packages / Page Turner / Docs", path: "/docs/" },
      { title: "Page Turner", trail: "Packages", path: "/package/" },
    ];
    expect(searched(entries, "page turner")[0]?.path).toBe("/package/");
    expect(searched(entries, "Page  Turner")[0]?.path).toBe("/package/");
  });

  test("keeps the list's order where two answer as well", () => {
    expect(searched(ENTRIES, "plain").map((entry) => entry.path)).toEqual([
      "/z-page-turner/plain/",
      "/knobs/plain/",
    ]);
  });

  test("answers nothing for no words, and no more than it is asked for", () => {
    expect(searched(ENTRIES, "   ")).toEqual([]);
    expect(searched(ENTRIES, "a", 2)).toHaveLength(2);
  });
});
