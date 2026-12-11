import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";

import PJAX from "../src/index.js";

// What of the browser's window the class reads: where the page is, and its onload.
const fakeWindow = { location: { origin: "https://example.com", href: "" }, onload: null };

beforeEach(() => {
  Object.assign(globalThis, { window: fakeWindow });
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("making the class", () => {
  test("takes 1.x's defaults when nothing is given", () => {
    const pjax = new PJAX();
    expect(pjax.container).toBe(".body");
    expect(pjax.links).toBe(".pjax-link");
    expect(pjax.replace.textContent).toEqual(["title"]);
    expect(pjax.replace.attribute.map(({ selector }) => selector)).toEqual([
      'meta[name$="title"]',
      'meta[name$="description"]',
      'meta[property^="og:"]',
      'meta[property^="article:"]',
      'link[rel="canonical"]',
    ]);
    expect(pjax.queue).toEqual([]);
  });

  test("takes a container, links and what is replaced, in that order", () => {
    const replace = { textContent: ["h1"], attribute: [] };
    const pjax = new PJAX("main", "a", replace);
    expect([pjax.container, pjax.links, pjax.replace]).toEqual(["main", "a", replace]);
  });

  test("takes a subclass's defaults", () => {
    class Mine extends PJAX {
      static override get DEFAULT_CONTAINER(): string {
        return "main";
      }
    }
    expect(new Mine().container).toBe("main");
  });

  test("gives each instance its own replace, so changing one leaves the next", () => {
    const first = new PJAX();
    first.replace.textContent.push("h1");
    expect(new PJAX().replace.textContent).toEqual(["title"]);
  });
});

describe("which links load", () => {
  test("loads a page on the same origin", () => {
    expect(PJAX.validPjaxLink("https://example.com/about")).toBe(true);
    expect(PJAX.validPjaxLink("https://example.com/blog/post/")).toBe(true);
  });

  test("leaves another origin to the browser", () => {
    expect(PJAX.validPjaxLink("https://elsewhere.com/about")).toBe(false);
  });

  test("leaves a file to the browser", () => {
    expect(PJAX.validPjaxLink("https://example.com/report.pdf")).toBe(false);
    expect(PJAX.validPjaxLink("https://example.com/about.html")).toBe(false);
  });
});

describe("the onload queue", () => {
  test("runs every function queued, in order", () => {
    const pjax = new PJAX();
    const ran: number[] = [];
    pjax.onload(() => ran.push(1)).onload(() => ran.push(2));
    pjax.execQueue();
    expect(ran).toEqual([1, 2]);
  });

  test("runs the queue on the window's load and after each request", () => {
    const pjax = new PJAX();
    let runs = 0;
    pjax.onload(() => {
      runs += 1;
    });
    (fakeWindow.onload as unknown as () => void)();
    pjax.afterLoad?.();
    expect(runs).toBe(2);
  });

  test("still runs the rest when one function throws", () => {
    const pjax = new PJAX();
    const ran: string[] = [];
    // 1.x logs a function that throws; the log is held here so the test prints nothing.
    const log = spyOn(globalThis.console, "log").mockImplementation(() => {});
    let logged = 0;
    try {
      pjax
        .onload(() => {
          throw new Error("no");
        })
        .onload(() => ran.push("after"));
      pjax.execQueue();
      // Read before the restore, which clears the calls.
      logged = log.mock.calls.length;
    } finally {
      log.mockRestore();
    }
    expect(logged).toBe(1);
    expect(ran).toEqual(["after"]);
  });
});
