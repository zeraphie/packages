/**
 * ─ The browser sniffer ─
 *
 * Reads which browser a user agent string names, and its major version,
 * as one string such as "Chrome 63", and tests them against patterns.
 */

/** Reads a browser and its major version from a user agent string. */
export default class BrowserSniffer {
  /** Finds a browser's name and major version in a user agent string. */
  static get browserRegex(): RegExp {
    return /(opera|chrome|safari|firefox|msie|trident(?=\/))\/?\s*(\d+)/i;
  }

  /** Finds Trident, the engine of Internet Explorer 11. */
  static get tridentRegex(): RegExp {
    return /trident/i;
  }

  /** Finds Internet Explorer 11's version, after `rv:`. */
  static get ieRegex(): RegExp {
    return /\brv[ :]+(\d+)/;
  }

  /** Finds Opera and Edge, which name Chrome in their user agent too. */
  static get chromeRegex(): RegExp {
    return /\b(OPR|Edge)\/(\d+)/;
  }

  /** Finds the version a browser gives after `Version/`, as Safari does. */
  static get versionRegex(): RegExp {
    return /version\/(\d+)/i;
  }

  /** This browser's user agent string. */
  static get ua(): string {
    return navigator.userAgent;
  }

  /**
   * The user agent string read.
   *
   * @default BrowserSniffer.ua
   */
  readonly userAgent: string;

  /** @param userAgent The user agent string to read; this browser's when none is given. */
  constructor(userAgent: string = BrowserSniffer.ua) {
    this.userAgent = userAgent;
  }

  /** The browser with its major version, such as "Chrome 63". */
  get browser(): string {
    const ua = this.userAgent;
    let matched: string[] = ua.match(BrowserSniffer.browserRegex) ?? [];

    if (BrowserSniffer.tridentRegex.test(matched[1] ?? "")) {
      const ie = BrowserSniffer.ieRegex.exec(ua);
      return `IE ${ie?.[1] ?? ""}`;
    }

    if (matched[1] === "Chrome") {
      const other = ua.match(BrowserSniffer.chromeRegex);
      if (other !== null) {
        return other.slice(1).join(" ").replace("OPR", "Opera");
      }
    }

    matched =
      matched[2] === undefined
        ? [navigator.appName, navigator.appVersion, "-?"]
        : [matched[1] ?? "", matched[2]];

    const version = ua.match(BrowserSniffer.versionRegex);
    if (version?.[1] !== undefined) {
      matched.splice(1, 1, version[1]);
    }

    return matched.join(" ");
  }

  /** The browser without its version, such as "Chrome". */
  get name(): string {
    const browser = this.browser;
    const space = browser.indexOf(" ");
    return space === -1 ? browser : browser.slice(0, space);
  }

  /** The browser's major version, such as "63". */
  get version(): string {
    const browser = this.browser;
    const space = browser.indexOf(" ");
    return space === -1 ? "" : browser.slice(space + 1);
  }

  /** Whether the browser with its version matches a pattern, any case: "chrome 63" matches. */
  matchBrowser(browser: string): boolean {
    return new RegExp(browser, "i").test(this.browser);
  }

  /** Whether the browser's name matches a pattern, any case. */
  matchName(name: string): boolean {
    return new RegExp(name, "i").test(this.name);
  }

  /** Whether the browser's major version matches a pattern. */
  matchVersion(version: string): boolean {
    return new RegExp(version, "i").test(this.version);
  }
}
