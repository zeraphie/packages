/**
 * ─ The knobs each example holds ─
 *
 * An example's knob keys, read from its scripts as the site builds: its
 * page names its entries, and the scripts they lead to name the keys.
 */

import { exampleKnobKeys } from "./docs/knob-links.js";
import { readExamplePage } from "./example-page.js";
import { EXAMPLE_PAGES, EXAMPLE_SCRIPTS, examplePagePath } from "./repo.js";

/** The knob keys one of a package's examples declares, each once. */
export function knobKeysOfExample(folder: string, example: string): string[] {
  const path = examplePagePath(folder, example);
  const { entries } = readExamplePage(EXAMPLE_PAGES[path] ?? "", path);
  return exampleKnobKeys(entries, EXAMPLE_SCRIPTS);
}
