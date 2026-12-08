import { describe, expect, test } from "bun:test";

import { findPackages } from "../../src/utils/packages.js";

const TURNER = "/packages/z-page-turner/package.json";

function examplePath(folder: string, example: string): string {
  return `/packages/${folder}/example/${example}/index.html`;
}

describe("finding the packages", () => {
  test("finds a package and its examples, in folder order", () => {
    const found = findPackages({ [TURNER]: { name: "z-page-turner" } }, [
      examplePath("z-page-turner", "react"),
      examplePath("z-page-turner", "plain"),
      examplePath("z-page-turner", "lit"),
    ]);
    expect(found).toEqual([{ name: "z-page-turner", examples: ["lit", "plain", "react"] }]);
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
      { name: "z-one", examples: ["plain"] },
      { name: "z-two", examples: ["lit"] },
    ]);
  });

  test("keeps a package with no examples, with none", () => {
    expect(findPackages({ [TURNER]: { name: "z-page-turner" } }, [])).toEqual([
      { name: "z-page-turner", examples: [] },
    ]);
  });

  test("leaves out examples in a folder that is not a package", () => {
    const found = findPackages({ [TURNER]: { name: "z-page-turner" } }, [
      examplePath("no-manifest", "plain"),
    ]);
    expect(found).toEqual([{ name: "z-page-turner", examples: [] }]);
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
  });
});
