import { describe, expect, test } from "bun:test";

import BrowserSniffer from "../src/index.js";

/** User agent strings as each browser sends them, and what the sniffer reads from them. */
const AGENTS = [
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    browser: "Chrome 131",
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
    browser: "Firefox 133",
  },
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    browser: "Safari 18",
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0",
    browser: "Opera 115",
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.19045",
    browser: "Edge 18",
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko",
    browser: "IE 11",
  },
  {
    ua: "Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)",
    browser: "MSIE 10",
  },
] as const;

describe("browser", () => {
  test.each(AGENTS)("reads $browser", ({ ua, browser }) => {
    expect(new BrowserSniffer(ua).browser).toBe(browser);
  });

  test("reads IE 11 again the same, as the version is found afresh each time", () => {
    const sniffer = new BrowserSniffer(AGENTS[5].ua);
    expect([sniffer.browser, sniffer.browser]).toEqual(["IE 11", "IE 11"]);
  });
});

describe("name and version", () => {
  test("split the browser at its first space", () => {
    const sniffer = new BrowserSniffer(AGENTS[0].ua);
    expect([sniffer.name, sniffer.version]).toEqual(["Chrome", "131"]);
  });
});

describe("matching", () => {
  const sniffer = new BrowserSniffer(AGENTS[1].ua);

  test("matches the browser, name and version in any case", () => {
    expect(sniffer.matchBrowser("firefox 133")).toBe(true);
    expect(sniffer.matchName("FIREFOX")).toBe(true);
    expect(sniffer.matchVersion("133")).toBe(true);
  });

  test("takes a pattern", () => {
    expect(sniffer.matchVersion("^1[0-9]{2}$")).toBe(true);
    expect(sniffer.matchName("chrome|safari")).toBe(false);
  });
});

describe("this browser", () => {
  test("is read when no user agent is given", () => {
    const sniffer = new BrowserSniffer();
    expect(sniffer.userAgent).toBe(BrowserSniffer.ua);
    expect(BrowserSniffer.ua).toBe(navigator.userAgent);
  });
});
