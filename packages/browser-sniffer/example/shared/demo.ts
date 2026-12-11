/**
 * ─ The demo's wiring ─
 *
 * What every example shares, whatever draws it: the knob panel, which
 * hands the example the user agent picked, at once and at each new pick.
 * The panel goes in the place the example gives, or beside the example
 * where the page offers a knob home, as the explorer does.
 */

import { KnobPanel, type ChoiceKnob } from "z-internal-knobs";
import { AGENTS } from "./agents.js";

/**
 * Shows the knob panel in `place`, and hands `sniff` the user agent picked, at once and at each new
 * pick: undefined for the browser the example runs in. Returns what undoes it: the panel goes.
 */
export function startDemo(
  place: Element,
  sniff: (userAgent: string | undefined) => void
): () => void {
  const pick = (value: string) => sniff(value === "" ? undefined : value);
  const agent: ChoiceKnob = {
    kind: "choice",
    key: "userAgent",
    label: "User agent",
    value: AGENTS[0].value,
    options: AGENTS,
    change: pick,
  };
  // The first value first: the panel then hands over any value kept from an earlier page.
  pick(agent.value);
  const panel = new KnobPanel({
    name: "z-browser-sniffer",
    groups: [{ name: "Sniff", knobs: [agent] }],
  });
  panel.show(place);
  return () => panel.remove();
}
