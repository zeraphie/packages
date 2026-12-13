/**
 * ─ The demo's wiring ─
 *
 * What every example adds once it has a generator and a place to show its
 * password, whatever drew it: the store its settings are held in, which
 * the generator follows, the first password, and the knob panel. The
 * panel goes in the place the example gives, or beside the example where
 * the page offers a knob home, as the explorer does.
 */

import { KnobPanel } from "z-internal-knobs";
import { exampleStore } from "z-packages-example-helper";
import type { PasswordGen } from "../../src/index.js";
import { knobGroups } from "./knobs.js";
import { createPasswordGenSlice } from "./state/slices/password-gen.js";

/**
 * Shows a password from `generator` in `output`, a new one for every knob, with the generator's
 * knobs in `place`. The generator takes its settings from the store, now and whenever one
 * changes. Returns what undoes it: the panel goes, the store is no longer followed, and the
 * password goes with them.
 */
export function startDemo(generator: PasswordGen, output: HTMLElement, place: Element): () => void {
  const show = (): void => {
    output.textContent = generator.password;
  };
  const store = exampleStore(createPasswordGenSlice);
  const { length, sets } = store.getState().passwordGen;
  generator.setLength(length).generateKeyspace(sets);
  // Only the setting that changed is set again, and each change shows a new password.
  const unfollow = store.subscribe(
    (state) => state.passwordGen,
    (settings, before) => {
      if (settings.length !== before.length) {
        generator.setLength(settings.length);
      }
      if (settings.sets !== before.sets) {
        generator.generateKeyspace(settings.sets);
      }
      show();
    }
  );
  const panel = new KnobPanel({
    name: "z-password-gen",
    groups: knobGroups(generator, show, store),
  });
  panel.show(place);
  show();
  return () => {
    unfollow();
    panel.remove();
    output.textContent = "";
  };
}
