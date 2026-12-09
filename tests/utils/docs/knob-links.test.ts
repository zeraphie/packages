import { describe, expect, test } from "bun:test";

import type { TableBlockRow } from "../../../src/utils/docs/blocks.js";
import {
  exampleKnobKeys,
  knobAnchor,
  knobExamples,
  knobKeysOf,
  optionLinks,
  scriptsReached,
} from "../../../src/utils/docs/knob-links.js";
import type { DocPageData } from "../../../src/utils/docs/loader.js";

const EXAMPLE = "/packages/z-page-turner/example";

const SOURCES = {
  [`${EXAMPLE}/plain/plain.ts`]: [
    'import readme from "../../README.md?raw";',
    'import { startDemo } from "../shared/demo.js";',
    'import { markBare } from "../shared/knobs.js";',
    'import { PageTurner } from "../../src/index.js";',
  ].join("\n"),
  [`${EXAMPLE}/react/react.tsx`]: 'import { ReadmeBook } from "./ReadmeBook.js";',
  [`${EXAMPLE}/react/ReadmeBook.tsx`]: 'import { startDemo } from "../shared/demo.js";',
  [`${EXAMPLE}/shared/demo.ts`]: 'import { knobGroups } from "./knobs.js";',
  [`${EXAMPLE}/shared/knobs.ts`]: [
    'const shape = { kind: "choice", key: "turnAnimation.shape", label: "Shape" };',
    'const time = { kind: "number", key: "turnAnimation.duration", label: "Time" };',
    "const summary = (values) => values[shape.key];",
  ].join("\n"),
  [`${EXAMPLE}/lit/lit.ts`]: "const nothing = 0;",
};

function row(key: string, type: string): TableBlockRow {
  return {
    key,
    anchor: `${type}.${key}`,
    depth: key.split(".").length - 1,
    type: "number",
    isOptional: true,
    default: undefined,
    html: "",
    tags: [],
  };
}

function page(slug: string, order: number, tables: [string, string[]][]): DocPageData {
  return {
    folder: "z-page-turner",
    slug,
    label: slug,
    order,
    pieces: [
      { kind: "markdown", html: "<p>[prose]</p>" },
      ...tables.map(([name, keys]) => ({
        kind: "block" as const,
        block: { kind: "table" as const, name, rows: keys.map((key) => row(key, name)) },
      })),
    ],
  };
}

describe("knobKeysOf", () => {
  test("reads each key written as a string, in order", () => {
    expect(knobKeysOf(SOURCES[`${EXAMPLE}/shared/knobs.ts`] ?? "")).toEqual([
      "turnAnimation.shape",
      "turnAnimation.duration",
    ]);
  });

  test("reads nothing from a script with no knobs", () => {
    expect(knobKeysOf(SOURCES[`${EXAMPLE}/lit/lit.ts`] ?? "")).toEqual([]);
  });
});

describe("scriptsReached", () => {
  test("follows relative imports through other folders, each script once", () => {
    expect(scriptsReached([`${EXAMPLE}/plain/plain.ts`], SOURCES)).toEqual([
      `${EXAMPLE}/plain/plain.ts`,
      `${EXAMPLE}/shared/demo.ts`,
      `${EXAMPLE}/shared/knobs.ts`,
    ]);
  });

  test("finds a .tsx script imported by its .js name", () => {
    expect(scriptsReached([`${EXAMPLE}/react/react.tsx`], SOURCES)).toEqual([
      `${EXAMPLE}/react/react.tsx`,
      `${EXAMPLE}/react/ReadmeBook.tsx`,
      `${EXAMPLE}/shared/demo.ts`,
      `${EXAMPLE}/shared/knobs.ts`,
    ]);
  });
});

describe("exampleKnobKeys", () => {
  test("gathers the keys of every script an example leads to", () => {
    expect(exampleKnobKeys([`${EXAMPLE}/react/react.tsx`], SOURCES)).toEqual([
      "turnAnimation.shape",
      "turnAnimation.duration",
    ]);
  });

  test("gives none for an example that leads to no knobs", () => {
    expect(exampleKnobKeys([`${EXAMPLE}/lit/lit.ts`], SOURCES)).toEqual([]);
  });
});

describe("optionLinks", () => {
  test("links a key to its row's page and anchor", () => {
    const links = optionLinks([
      page("config", 1, [["PageTurnerConfig", ["turnAnimation.duration"]]]),
    ]);
    expect(links.get("turnAnimation.duration")).toBe(
      "/z-page-turner/docs/config/#PageTurnerConfig.turnAnimation.duration"
    );
  });

  test("takes the first table that holds a key, in the pages' order", () => {
    const links = optionLinks([
      page("config", 1, [
        ["PageTurnerConfig", ["wheel"]],
        ["PageTurnerOptions", ["wheel", "flickSpeed"]],
      ]),
      page("options", 2, [["PageTurnerOptions", ["flickSpeed"]]]),
    ]);
    expect(links.get("wheel")).toBe("/z-page-turner/docs/config/#PageTurnerConfig.wheel");
    expect(links.get("flickSpeed")).toBe(
      "/z-page-turner/docs/config/#PageTurnerOptions.flickSpeed"
    );
  });

  test("holds no link for a key no row has", () => {
    expect(optionLinks([page("config", 1, [["PageTurnerConfig", ["wheel"]]])]).has("fan")).toBe(
      false
    );
  });
});

describe("knobExamples", () => {
  test("lists each example holding a key, landing on the knob", () => {
    const byKey = knobExamples([
      {
        link: { label: "plain", path: "/z-page-turner/plain/", isCurrent: false },
        keys: ["a", "b"],
      },
      { link: { label: "lit", path: "/z-page-turner/lit/", isCurrent: false }, keys: ["b"] },
    ]);
    expect(byKey.get("a")?.map((found) => found.label)).toEqual(["plain"]);
    expect(byKey.get("b")).toEqual([
      { label: "plain", path: `/z-page-turner/plain/#${knobAnchor("b")}` },
      { label: "lit", path: `/z-page-turner/lit/#${knobAnchor("b")}` },
    ]);
  });
});
