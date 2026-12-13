import { describe, expect, test } from "bun:test";

import { pageCrumbs } from "../../src/utils/breadcrumbs.js";

const link = (label: string, path: string, isCurrent = false) => ({ label, path, isCurrent });

describe("a page's breadcrumbs", () => {
  test("read group, package, section and page, the page last and current", () => {
    const sections = [
      {
        label: "Examples",
        links: [link("plain", "/z-pjax/plain/"), link("lit", "/z-pjax/lit/", true)],
      },
      { label: "Docs", links: [link("Config", "/z-pjax/docs/config/")] },
    ];
    expect(pageCrumbs("Packages", "Pjax", sections)).toEqual([
      { label: "Packages", path: "/", isCurrent: false },
      { label: "Pjax", isCurrent: false },
      { label: "Examples", isCurrent: false },
      { label: "lit", path: "/z-pjax/lit/", isCurrent: true },
    ]);
  });

  test("link only the steps that have a page: the group, to the home page, and the page itself", () => {
    const sections = [
      { label: "Examples", links: [link("plain", "/knobs/plain/")] },
      {
        label: "Docs",
        links: [link("Knobs", "/knobs/docs/knobs/"), link("Panel", "/knobs/docs/panel/", true)],
      },
    ];
    const crumbs = pageCrumbs("Internal", "Knobs", sections);
    expect(crumbs.map((crumb) => crumb.label)).toEqual(["Internal", "Knobs", "Docs", "Panel"]);
    expect(crumbs.map((crumb) => crumb.path)).toEqual([
      "/",
      undefined,
      undefined,
      "/knobs/docs/panel/",
    ]);
  });

  test("stop at the package for a place that is none of its pages", () => {
    const sections = [{ label: "Examples", links: [link("plain", "/z-pjax/plain/")] }];
    expect(pageCrumbs("Packages", "Pjax", sections)).toEqual([
      { label: "Packages", path: "/", isCurrent: false },
      { label: "Pjax", isCurrent: false },
    ]);
  });
});
