/**
 * ─ What the sniffer read ─
 *
 * The readings every example shows, taken from a sniffer once, so each
 * framework only draws them.
 */

import type { BrowserSniffer } from "../../src/index.js";
import { NAMES } from "./agents.js";

/** What a sniffer read: the user agent, the browser, its name and version, and each name tested. */
export interface Reading {
  readonly userAgent: string;
  readonly browser: string;
  readonly name: string;
  readonly version: string;
  readonly names: readonly { readonly name: string; readonly isMatched: boolean }[];
}

/** What a sniffer reads, with `matchName` tried for each of the example's names. */
export function readingOf(sniffer: BrowserSniffer): Reading {
  return {
    userAgent: sniffer.userAgent,
    browser: sniffer.browser,
    name: sniffer.name,
    version: sniffer.version,
    names: NAMES.map((name) => ({ name, isMatched: sniffer.matchName(name) })),
  };
}
