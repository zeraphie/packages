import { beforeAll, describe, expect, test } from "bun:test";
import { join } from "node:path";

import { readApi, typeTable, type ApiModel } from "z-internal-api-reader";

import { DEFAULT_OPTIONS } from "../src/options.js";

test("the starting options are the ones judged in the example, and the journal's page widths", () => {
  expect(DEFAULT_OPTIONS).toEqual({
    turnAnimation: {
      shape: "arc",
      duration: 760,
      ease: "in-out",
      bend: 0.9,
      twist: 0.24,
      shade: 0.45,
      shadow: 0.4,
      fanGap: 0.2,
    },
    pageWidth: { min: 360, max: 500 },
    turnOverPast: 0.5,
    flickSpeed: 0.4,
    cornerTint: 0.35,
    wheel: false,
  });
});

// Each option's value in DEFAULT_OPTIONS, by its path, such as `turnAnimation.duration`.
function leavesOf(value: object, path = ""): [string, unknown][] {
  return Object.entries(value).flatMap(([key, held]): [string, unknown][] =>
    typeof held === "object" && held !== null
      ? leavesOf(held as object, `${path}${key}.`)
      : [[`${path}${key}`, held]]
  );
}

describe("the @default tags", () => {
  let model: ApiModel;

  beforeAll(async () => {
    model = await readApi(join(import.meta.dir, "..", "src", "index.ts"));
  });

  for (const name of ["PageTurnerOptions", "PageTurnerConfig"]) {
    test(`on ${name} each say the value DEFAULT_OPTIONS starts with`, () => {
      const tagged = Object.fromEntries(
        typeTable(model, name).map((row) => [row.key, row.default])
      );
      for (const [key, value] of leavesOf(DEFAULT_OPTIONS)) {
        expect({ key, value: JSON.parse(tagged[key] ?? "null") }).toEqual({ key, value });
      }
    });
  }
});
