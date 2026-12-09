import { describe, expect, test } from "bun:test";

import { navigateThroughRouter } from "../../../src/utils/router/navigate.js";

describe("navigateThroughRouter", () => {
  test("registers a delegate that hands each address to the router", () => {
    const went: string[] = [];
    let delegate: ((href: string) => void) | undefined;
    navigateThroughRouter(
      (handed) => {
        delegate = handed;
      },
      (href) => went.push(href)
    );
    delegate?.("/packages/knobs/plain/");
    expect(went).toEqual(["/packages/knobs/plain/"]);
  });
});
