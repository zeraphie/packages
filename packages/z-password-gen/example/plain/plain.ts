/**
 * ─ A plain example ─
 *
 * The password generator with no framework: a password shown in the
 * page's output, a new one for each knob, with the knob panel above it.
 * Stopping takes the panel and the password away.
 */

import { runExample } from "z-packages-example-helper";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
// #region snippet
import PasswordGen from "../../src/index.js";

// #endregion

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

runExample(() => {
  const demo = need<HTMLElement>(".demo");
  const knobs = need<HTMLElement>(".knobs");
  const output = need<HTMLOutputElement>(".password");

  demo.toggleAttribute("data-bare", markBare());

  // #region snippet
  const generator = new PasswordGen().setLength(16).generateKeyspace("luns");
  output.textContent = generator.password;
  // #endregion

  return startDemo(generator, output, knobs);
});
