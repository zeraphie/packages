import { describe, expect, test } from "bun:test";

import type { ApiExport, ApiModel } from "z-internal-api-reader";

import { literalUnions, withUnionsWritten } from "../../../src/utils/docs/unions.js";

function alias(name: string, type: string): ApiExport {
  return { name, kind: "type", doc: "", tags: [], type, fields: [], members: [], signatures: [] };
}

const MODEL: ApiModel = {
  entry: "src/index.ts",
  exports: [
    alias("Shape", '"arc" | "peel"'),
    alias("PerView", "1 | 2"),
    alias("Value", "string | number | boolean"),
    alias("Start", "() => () => void"),
    alias("Setting", '\n  | { readonly shape?: "arc" | null }\n  | null'),
    { ...alias("Config", "Config"), kind: "interface" },
  ],
};

describe("literalUnions", () => {
  test("holds only the aliases for a union of literals", () => {
    expect([...literalUnions(MODEL)]).toEqual([
      ["Shape", '"arc" | "peel"'],
      ["PerView", "1 | 2"],
    ]);
  });
});

describe("withUnionsWritten", () => {
  const unions = literalUnions(MODEL);

  test("writes a literal union out where its name is the whole type", () => {
    expect(withUnionsWritten("Shape", unions)).toBe('"arc" | "peel"');
  });

  test("writes it out where its name is one member of a union", () => {
    expect(withUnionsWritten("PerView | number", unions)).toBe("1 | 2 | number");
  });

  test("leaves a name inside brackets, and a type naming none, as written", () => {
    expect(withUnionsWritten("readonly Shape[]", unions)).toBe("readonly Shape[]");
    expect(withUnionsWritten("Partial<Shape>", unions)).toBe("Partial<Shape>");
    expect(withUnionsWritten("(to: Shape) => void", unions)).toBe("(to: Shape) => void");
    expect(withUnionsWritten("string | number", unions)).toBe("string | number");
  });

  test("does not split a union inside quotes", () => {
    expect(withUnionsWritten('"a | b" | Shape', unions)).toBe('"a | b" | "arc" | "peel"');
  });
});
