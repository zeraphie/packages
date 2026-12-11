/**
 * ─ The demo's wiring ─
 *
 * What every example adds once it has a generator and a place to show its
 * password, whatever drew it: the first password, and the knob panel. The
 * panel goes in the place the example gives, or beside the example where
 * the page offers a knob home, as the explorer does.
 */

import { KnobPanel } from "z-internal-knobs";
import type { PasswordGen } from "../../src/index.js";
import { knobGroups } from "./knobs.js";

/**
 * Shows a password from `generator` in `output`, a new one for every knob, with the generator's
 * knobs in `place`. Returns what undoes it: the panel goes, and the password with it.
 */
export function startDemo(generator: PasswordGen, output: HTMLElement, place: Element): () => void {
  const show = (): void => {
    output.textContent = generator.password;
  };
  const panel = new KnobPanel({ name: "z-password-gen", groups: knobGroups(generator, show) });
  panel.show(place);
  show();
  return () => {
    panel.remove();
    output.textContent = "";
  };
}
