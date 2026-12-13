/**
 * ─ A plain example ─
 *
 * The sniffer with no framework: what it reads of the user agent the
 * knob picks is written into the page each time the pick changes.
 */

import { runExample } from "z-packages-example-helper";
import { startDemo } from "../shared/demo.js";
import { readingOf } from "../shared/reading.js";
// #region snippet
import BrowserSniffer from "../../src/index.js";

// #endregion

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

/** Writes what a sniffer read into the page's reading. */
function show(sniffer: BrowserSniffer): void {
  const reading = readingOf(sniffer);
  for (const key of ["browser", "name", "version"] as const) {
    need(`[data-read="${key}"]`).textContent = reading[key];
  }
  need(".reading .agent").textContent = reading.userAgent;
  need(".reading ul").replaceChildren(
    ...reading.names.map(({ name, isMatched }) => {
      const item = document.createElement("li");
      item.textContent = name;
      item.toggleAttribute("data-matched", isMatched);
      return item;
    })
  );
}

runExample(() =>
  startDemo(need(".knobs"), (userAgent) => {
    // #region snippet
    const sniffer = new BrowserSniffer(userAgent);
    // #endregion
    show(sniffer);
  })
);
