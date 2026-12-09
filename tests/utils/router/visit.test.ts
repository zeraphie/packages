import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { onPageVisit } from "../../../src/utils/router/visit.js";

/** A page-show event, as the browser sends one: from the back-forward cache or not. */
function pageshow(persisted: boolean): Event {
  return Object.assign(new Event("pageshow"), { persisted });
}

const held = { document: globalThis.document, window: globalThis.window };

beforeEach(() => {
  Object.assign(globalThis, { document: new EventTarget(), window: new EventTarget() });
});

afterEach(() => {
  Object.assign(globalThis, held);
});

/** Wires a visit that logs its arrivals and departures, and whether its signal aborted. */
function logged(): string[] {
  const log: string[] = [];
  onPageVisit((signal) => {
    log.push("arrive");
    signal.addEventListener("abort", () => log.push("abort"));
    return () => log.push("teardown");
  });
  return log;
}

describe("onPageVisit", () => {
  test("arrives once when the module runs and page-load follows for the same arrival", () => {
    const log = logged();
    document.dispatchEvent(new Event("astro:page-load"));
    expect(log).toEqual(["arrive"]);
  });

  test("aborts the signal, then tears down, before the swap", () => {
    const log = logged();
    document.dispatchEvent(new Event("astro:before-swap"));
    expect(log).toEqual(["arrive", "abort", "teardown"]);
  });

  test("arrives again on the next page-load after a departure", () => {
    const log = logged();
    document.dispatchEvent(new Event("astro:before-swap"));
    document.dispatchEvent(new Event("astro:page-load"));
    expect(log).toEqual(["arrive", "abort", "teardown", "arrive"]);
  });

  test("departs on pagehide, and arrives again when the back-forward cache shows the page", () => {
    const log = logged();
    window.dispatchEvent(new Event("pagehide"));
    window.dispatchEvent(pageshow(false));
    window.dispatchEvent(pageshow(true));
    expect(log).toEqual(["arrive", "abort", "teardown", "arrive"]);
  });

  test("lets a setup that finds nothing on the page return nothing", () => {
    onPageVisit(() => undefined);
    expect(() => document.dispatchEvent(new Event("astro:before-swap"))).not.toThrow();
  });
});
