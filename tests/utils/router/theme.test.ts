import { describe, expect, test } from "bun:test";

import { stampTheme } from "../../../src/utils/router/theme.js";

/** A document whose html element holds the given attributes. */
function page(attributes: Record<string, string> = {}) {
  const held = new Map(Object.entries(attributes));
  return {
    held,
    documentElement: {
      getAttribute: (name: string) => held.get(name) ?? null,
      setAttribute: (name: string, value: string) => void held.set(name, value),
    },
  };
}

describe("stampTheme", () => {
  test("gives the incoming page the theme the current one shows", () => {
    const next = page();
    stampTheme(page({ "data-theme": "light" }), next, "dark");
    expect(next.held.get("data-theme")).toBe("light");
  });

  test("gives the fallback when the current page shows no theme", () => {
    const next = page();
    stampTheme(page(), next, "dark");
    expect(next.held.get("data-theme")).toBe("dark");
  });
});
