/**
 * ─ The demo's knobs ─
 *
 * The password generator's knobs, written once for the plain, Lit and
 * React examples: a new password, its length and its character sets, and
 * what they come to. Each knob that holds a value is keyed by the public
 * option it sets, and the panel is named for the package, so a value set
 * on one example is still set on the others.
 */

import type { ChoiceKnob, KnobGroup, NumberKnob } from "z-internal-knobs";
import { PasswordGen } from "../../src/index.js";
import { strengthOf } from "./strength.js";

/** The generator's knobs, in the panel's groups; `show` draws a new password where it is seen. */
export function knobGroups(generator: PasswordGen, show: () => void): KnobGroup[] {
  const length: NumberKnob = {
    kind: "number",
    key: "length",
    label: "Length",
    value: PasswordGen.default_length,
    min: PasswordGen.minimum_length,
    max: 64,
    step: 1,
    change: (value) => {
      generator.setLength(value);
      show();
    },
  };
  const sets: ChoiceKnob<string> = {
    kind: "choice",
    key: "sets",
    label: "Sets",
    value: PasswordGen.default_sets,
    options: [
      { label: "luns", value: "luns" },
      { label: "lun", value: "lun" },
      { label: "lu", value: "lu" },
      { label: "n", value: "n" },
      { label: "lunsw", value: "lunsw" },
    ],
    change: (value) => {
      generator.generateKeyspace(value);
      show();
    },
  };
  return [
    {
      name: "Generate",
      knobs: [
        {
          kind: "action",
          label: "Generate",
          actions: [{ label: "New password", run: show, isMain: true }],
        },
      ],
    },
    {
      name: "Options",
      knobs: [length, sets],
      summary: (values) => `${String(values[length.key])}, ${String(values[sets.key])}`,
    },
    {
      name: "State",
      knobs: [
        {
          kind: "readout",
          label: "Keyspace",
          read: () => `${generator.keyspace.length} characters`,
        },
        {
          kind: "readout",
          label: "Strength",
          read: () => `${strengthOf(generator.length, generator.keyspace.length)} bits`,
        },
      ],
    },
  ];
}

/**
 * Whether the address asks for the password alone ("?bare"), marking the page's body so its own
 * heading and words step aside.
 */
export function markBare(): boolean {
  const isBare = new URLSearchParams(location.search).has("bare");
  document.body.toggleAttribute("data-bare", isBare);
  return isBare;
}
