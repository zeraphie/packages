import { describe, expect, test } from "bun:test";

import { SHORT_TYPE_LENGTH, shortTypeOf } from "../../../src/utils/docs/short-type.js";

describe("shortTypeOf", () => {
  test("shows a short type as written", () => {
    expect(shortTypeOf("readonly number[]")).toBe("readonly number[]");
    expect(shortTypeOf('"arc" | "peel"')).toBe('"arc" | "peel"');
  });

  test("names what kind of type a long one is", () => {
    expect(shortTypeOf('"next" | "previous" | "first" | "last" | number')).toBe("union");
    expect(shortTypeOf("(element: HTMLElement, at: number) => void")).toBe("function");
    expect(shortTypeOf("{ readonly from: number; readonly to: number }")).toBe("object");
  });

  test("keeps a long generic's name, leaving out what it is given", () => {
    expect(shortTypeOf("Partial<PageTurnerTurnAnimation>")).toBe("Partial<…>");
    expect(shortTypeOf("readonly Map<string, readonly KnobValue[]>[]")).toBe("readonly Map<…>[]");
  });

  test("cuts anything else to the short length", () => {
    const short = shortTypeOf("SomeVeryLongTypeNameThatGoesOnAndOn");
    expect(short.endsWith("…")).toBe(true);
    expect(short.length).toBe(SHORT_TYPE_LENGTH);
  });

  test("leaves a union inside brackets to the generic's rule", () => {
    expect(shortTypeOf("ReadonlyArray<'one' | 'two' | 'three' | 'four'>")).toBe("ReadonlyArray<…>");
  });
});
