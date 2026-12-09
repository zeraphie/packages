import { describe, expect, test } from "bun:test";

import { holdPersistedCopies } from "../../../src/utils/router/persist.js";

/** A stand-in element: its tag, its attributes, and what it was replaced with. */
class Stub {
  readonly attributes = new Map<string, string>();
  replacedWith: Stub | undefined;
  constructor(
    readonly localName: string,
    persist?: string
  ) {
    if (persist !== undefined) {
      this.attributes.set("data-astro-transition-persist", persist);
    }
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  replaceWith(other: Stub): void {
    this.replacedWith = other;
  }
}

/** A stand-in document holding the given persisted elements. */
function page(elements: Stub[]) {
  return {
    querySelectorAll: () => elements,
    querySelector: (selector: string) =>
      elements.find((element) =>
        selector.includes(`"${element.getAttribute("data-astro-transition-persist")}"`)
      ) ?? null,
    createElement: (tag: string) => new Stub(tag),
  };
}

describe("holdPersistedCopies", () => {
  test("holds back a custom element the current page already keeps, as a template with its mark", () => {
    const copy = new Stub("hp-background", "background");
    const held = holdPersistedCopies(
      page([new Stub("hp-background", "background")]) as never,
      page([copy]) as never
    );
    expect([
      held,
      copy.replacedWith?.localName,
      copy.replacedWith?.getAttribute("data-astro-transition-persist"),
    ]).toEqual([1, "template", "background"]);
  });

  test("leaves a plain element, and one the current page does not keep, as they are", () => {
    const plain = new Stub("nav", "sidebar");
    const fresh = new Stub("hp-background", "background");
    const held = holdPersistedCopies(
      page([new Stub("nav", "sidebar")]) as never,
      page([plain, fresh]) as never
    );
    expect([held, plain.replacedWith, fresh.replacedWith]).toEqual([0, undefined, undefined]);
  });
});
