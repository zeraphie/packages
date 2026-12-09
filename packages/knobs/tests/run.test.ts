import { afterEach, describe, expect, test } from "bun:test";

import { offerExampleHost, runExample, type ExampleStart } from "../src/run.js";

const HOST = Symbol.for("z-internal-knobs:example-host");

afterEach(() => {
  delete (globalThis as Record<symbol, unknown>)[HOST];
});

describe("runExample", () => {
  test("starts the example at once when no page offers a host", () => {
    let starts = 0;
    runExample(() => {
      starts += 1;
      return () => {};
    });
    expect(starts).toBe(1);
  });

  test("hands the start to the host a page offers, without starting it", () => {
    const handed: ExampleStart[] = [];
    let starts = 0;
    offerExampleHost((start) => handed.push(start));
    const start: ExampleStart = () => {
      starts += 1;
      return () => {};
    };
    runExample(start);
    expect([handed, starts]).toEqual([[start], 0]);
  });
});
