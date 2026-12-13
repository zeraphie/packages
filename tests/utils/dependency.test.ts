import { describe, expect, test } from "bun:test";

import { packageDependencies } from "../../src/utils/dependency.js";

describe("what a package needs once installed", () => {
  test("is its dependencies, then its peer dependencies, each in the manifest's order", () => {
    const manifest = {
      peerDependencies: { react: "^19.0.0" },
      dependencies: { zustand: "^5.0.0", immer: "^10.1.0" },
    };
    expect(packageDependencies(manifest)).toEqual([
      { name: "zustand", range: "^5.0.0", isPeer: false },
      { name: "immer", range: "^10.1.0", isPeer: false },
      { name: "react", range: "^19.0.0", isPeer: true },
    ]);
  });

  test("leaves out what it needs only to be built or shown", () => {
    expect(
      packageDependencies({ devDependencies: { "pixi.js": "^8.20.1", lit: "^3.3.3" } })
    ).toEqual([]);
  });

  test("leaves out the repo's own packages taken from the workspace", () => {
    expect(packageDependencies({ dependencies: { "z-astro-helpers": "workspace:*" } })).toEqual([]);
  });

  test("is nothing for a package marked private, which is never installed", () => {
    expect(packageDependencies({ private: true, dependencies: { shiki: "^4.6.1" } })).toEqual([]);
  });

  test("is nothing for a manifest that names none, or for no manifest", () => {
    expect(packageDependencies({ name: "z-pjax" })).toEqual([]);
    expect(packageDependencies(undefined)).toEqual([]);
    expect(packageDependencies({ dependencies: "none" })).toEqual([]);
  });
});
