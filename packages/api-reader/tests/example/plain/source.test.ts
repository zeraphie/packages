import { describe, expect, test } from "bun:test";

import { everyKept, keyOf, TAG_KINDS, withTags } from "../../../example/plain/source.js";

const SOURCE = [
  "/**",
  " * A lamp.",
  " *",
  " * @param after - How long,",
  " *   in milliseconds.",
  " * @throws With no target.",
  " */",
  "/** Short. */",
].join("\n");

describe("withTags", () => {
  test("keeps the source as it is when every kind is kept", () => {
    expect(withTags(SOURCE, TAG_KINDS)).toBe(SOURCE);
  });

  test("takes out a tag with the lines that carry on its text", () => {
    expect(withTags(SOURCE, ["throws"])).toBe(
      ["/**", " * A lamp.", " *", " * @throws With no target.", " */", "/** Short. */"].join("\n")
    );
  });

  test("takes out the blank line left hanging before the close", () => {
    expect(withTags(SOURCE, [])).toBe(["/**", " * A lamp.", " */", "/** Short. */"].join("\n"));
  });

  test("keeps a tag of a kind the toggles do not change", () => {
    const see = "/**\n * A.\n *\n * @see B\n */";
    expect(withTags(see, [])).toBe(see);
  });
});

describe("keyOf", () => {
  test("names the kept kinds in the panel's order, whatever order they come in", () => {
    expect(keyOf(["param", "default"])).toBe("default+param");
    expect(keyOf([])).toBe("");
  });
});

describe("everyKept", () => {
  test("gives every set of kinds once, all of them first and none last", () => {
    const sets = everyKept();
    expect(sets).toHaveLength(32);
    expect(new Set(sets.map(keyOf)).size).toBe(32);
    expect(sets[0]).toEqual([...TAG_KINDS]);
    expect(sets.at(-1)).toEqual([]);
  });
});
