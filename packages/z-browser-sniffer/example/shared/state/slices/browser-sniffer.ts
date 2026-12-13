/**
 * ─ The sniffer's settings ─
 *
 * What the examples' knob sets, held in a store: the user agent to read.
 * Every example of the package reads the same slice.
 */

import type { ExampleSlice } from "z-packages-example-helper";
import { AGENTS } from "../../agents.js";

/** The sniffer's slice of example state: the user agent picked, and how it is picked. */
export interface BrowserSnifferSlice {
  readonly browserSniffer: {
    /** The user agent string to read; "" is the browser the example runs in. */
    readonly userAgent: string;
  };
  /** Picks the user agent to read. */
  setBrowserSniffer(userAgent: string): void;
}

/** Makes the sniffer's slice, starting at the browser the example runs in. */
export const createBrowserSnifferSlice: ExampleSlice<BrowserSnifferSlice> = (set) => ({
  browserSniffer: { userAgent: AGENTS[0].value },
  setBrowserSniffer: (userAgent) =>
    set((state) => {
      state.browserSniffer.userAgent = userAgent;
    }),
});
