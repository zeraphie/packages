import { afterEach, describe, expect, test } from "bun:test";

import { failureText } from "../src/failure.js";
import { guarded, offerExampleHost, runExample, type ExampleStart } from "../src/run.js";

const HOST = Symbol.for("z-packages-example-helper:example-host");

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
    expect([handed.length, starts]).toEqual([1, 0]);
    handed[0]?.();
    expect(starts).toBe(1);
  });
});

describe("a start that cannot throw", () => {
  test("is the start itself when it does not throw: its stop, and nothing reported", () => {
    const stop = (): void => {};
    let reports = 0;
    const safe = guarded(
      () => stop,
      () => {
        reports += 1;
        return () => {};
      }
    );
    expect(safe()).toBe(stop);
    expect(reports).toBe(0);
  });

  test("reports what a start threw, and stops by taking the report away", () => {
    const thrown = new Error("no view");
    const seen: unknown[] = [];
    let taken = 0;
    const safe = guarded(
      () => {
        throw thrown;
      },
      (error) => {
        seen.push(error);
        return () => {
          taken += 1;
        };
      }
    );
    const stop = safe();
    expect(seen).toEqual([thrown]);
    stop();
    expect(taken).toBe(1);
  });
});

describe("what went wrong, in words", () => {
  test("is an error's message, or its name when it has none", () => {
    expect(failureText(new Error("no view"))).toBe("no view");
    expect(failureText(new RangeError(""))).toBe("RangeError");
  });

  test("is anything else as text", () => {
    expect(failureText("gone")).toBe("gone");
    expect(failureText(undefined)).toBe("undefined");
  });
});
