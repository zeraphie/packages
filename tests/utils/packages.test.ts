import { describe, expect, test } from "bun:test";

import { findPackages } from "../../src/utils/packages.js";

const TURNER = "/packages/z-page-turner/package.json";
const TURNER_INDEX = "/packages/z-page-turner/example/index.html";

function linksTo(hrefs: readonly string[]): string {
  return hrefs.map((href) => `<li><a href="${href}"><h2>${href}</h2></a></li>`).join("\n");
}

function examplePath(folder: string, example: string): string {
  return `/packages/${folder}/example/${example}/index.html`;
}

describe("finding the packages", () => {
  test("finds a package and its examples, in folder order without an index page", () => {
    const found = findPackages({ [TURNER]: { name: "z-page-turner" } }, [
      examplePath("z-page-turner", "react"),
      examplePath("z-page-turner", "plain"),
      examplePath("z-page-turner", "lit"),
    ]);
    expect(found).toEqual([
      {
        name: "z-page-turner",
        folder: "z-page-turner",
        examples: ["lit", "plain", "react"],
        isPrivate: false,
      },
    ]);
  });

  test("takes the version its manifest gives, and none when it gives none", () => {
    const found = findPackages(
      {
        [TURNER]: { name: "z-page-turner", version: "0.1.0" },
        "/packages/knobs/package.json": { name: "z-internal-knobs", version: 3 },
      },
      []
    );
    expect(found.map((one) => one.version)).toEqual([undefined, "0.1.0"]);
  });

  test("orders the examples as the package's index page links them", () => {
    const found = findPackages(
      { [TURNER]: { name: "z-page-turner" } },
      ["lit", "plain", "react"].map((example) => examplePath("z-page-turner", example)),
      { [TURNER_INDEX]: linksTo(["./plain/", "./lit/", "./react/"]) }
    );
    expect(found[0]?.examples).toEqual(["plain", "lit", "react"]);
  });

  test("reads a link with or without ./ and index.html", () => {
    const found = findPackages(
      { [TURNER]: { name: "z-page-turner" } },
      ["a", "b", "c"].map((example) => examplePath("z-page-turner", example)),
      { [TURNER_INDEX]: linksTo(["c/index.html", "./b/index.html", "a/"]) }
    );
    expect(found[0]?.examples).toEqual(["c", "b", "a"]);
  });

  test("puts examples the index page does not link after the linked, in folder order", () => {
    const found = findPackages(
      { [TURNER]: { name: "z-page-turner" } },
      ["zeta", "alpha", "react", "plain"].map((example) => examplePath("z-page-turner", example)),
      { [TURNER_INDEX]: linksTo(["./react/", "./gone/", "./plain/", "https://example.com/"]) }
    );
    expect(found[0]?.examples).toEqual(["react", "plain", "alpha", "zeta"]);
  });

  test("lists packages by their published name, not their folder", () => {
    const found = findPackages(
      {
        "/packages/a-folder/package.json": { name: "z-zebra" },
        "/packages/z-folder/package.json": { name: "z-aardvark" },
      },
      []
    );
    expect(found.map((each) => each.name)).toEqual(["z-aardvark", "z-zebra"]);
  });

  test("gives each package only the examples in its own folder", () => {
    const found = findPackages(
      {
        "/packages/one/package.json": { name: "z-one" },
        "/packages/two/package.json": { name: "z-two" },
      },
      [examplePath("one", "plain"), examplePath("two", "lit")]
    );
    expect(found).toEqual([
      { name: "z-one", folder: "one", examples: ["plain"], isPrivate: false },
      { name: "z-two", folder: "two", examples: ["lit"], isPrivate: false },
    ]);
  });

  test("keeps a package with no examples, with none", () => {
    expect(findPackages({ [TURNER]: { name: "z-page-turner" } }, [])).toEqual([
      { name: "z-page-turner", folder: "z-page-turner", examples: [], isPrivate: false },
    ]);
  });

  test("leaves out examples in a folder that is not a package", () => {
    const found = findPackages({ [TURNER]: { name: "z-page-turner" } }, [
      examplePath("no-manifest", "plain"),
    ]);
    expect(found).toEqual([
      { name: "z-page-turner", folder: "z-page-turner", examples: [], isPrivate: false },
    ]);
  });

  test("says which packages are private, internal to the repo", () => {
    const found = findPackages(
      {
        "/packages/knobs/package.json": { name: "knobs", private: true },
        [TURNER]: { name: "z-page-turner" },
        "/packages/odd/package.json": { name: "z-odd", private: "yes" },
      },
      []
    );
    expect(found.map((each) => [each.name, each.isPrivate])).toEqual([
      ["knobs", true],
      ["z-odd", false],
      ["z-page-turner", false],
    ]);
  });

  test("finds nothing in a repo with no packages", () => {
    expect(findPackages({}, [])).toEqual([]);
  });

  test("refuses a manifest with no name", () => {
    expect(() => findPackages({ [TURNER]: { version: "1.0.0" } }, [])).toThrow(Error);
    expect(() => findPackages({ [TURNER]: { name: "" } }, [])).toThrow(Error);
    expect(() => findPackages({ [TURNER]: null }, [])).toThrow(Error);
  });

  test("refuses a path that is not a package's manifest or an example's page", () => {
    expect(() => findPackages({ "/packages/z-page-turner/other.json": {} }, [])).toThrow(Error);
    expect(() => findPackages({}, ["/packages/z-page-turner/example/index.html"])).toThrow(Error);
    expect(() =>
      findPackages({}, ["/packages/z-page-turner/example/shared/deep/index.html"])
    ).toThrow(Error);
    expect(() => findPackages({}, [], { "/packages/z-page-turner/index.html": "" })).toThrow(Error);
  });
});
