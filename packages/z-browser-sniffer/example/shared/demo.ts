/**
 * ─ The demo's wiring ─
 *
 * What every example shares, whatever draws it: the store that holds the
 * user agent picked, which the example is handed at once and at each new
 * pick, and the knob panel that picks it.
 * The panel goes in the place the example gives, or beside the example
 * where the page offers a knob home, as the explorer does.
 */

import { KnobPanel, type ChoiceKnob } from "z-internal-knobs";
import { exampleStore } from "z-packages-example-helper";
import { AGENTS } from "./agents.js";
import { createBrowserSnifferSlice } from "./state/slices/browser-sniffer.js";

/**
 * Shows the knob panel in `place`, and hands `sniff` the user agent picked, at once and at each new
 * pick: undefined for the browser the example runs in. Returns what undoes it: the panel goes,
 * and the store is no longer followed.
 */
export function startDemo(
  place: Element,
  sniff: (userAgent: string | undefined) => void
): () => void {
  const store = exampleStore(createBrowserSnifferSlice);
  const pick = (value: string) => sniff(value === "" ? undefined : value);
  const agent: ChoiceKnob = {
    kind: "choice",
    key: "userAgent",
    label: "User agent",
    value: AGENTS[0].value,
    options: AGENTS,
    read: () => store.getState().browserSniffer.userAgent,
    change: store.getState().setBrowserSniffer,
  };
  // What the store holds first, then each new pick.
  pick(store.getState().browserSniffer.userAgent);
  const unfollow = store.subscribe((state) => state.browserSniffer.userAgent, pick);
  const panel = new KnobPanel({
    name: "z-browser-sniffer",
    groups: [{ name: "Sniff", knobs: [agent] }],
  });
  panel.show(place);
  return () => {
    unfollow();
    panel.remove();
  };
}
