/**
 * ─ The password generator's settings ─
 *
 * What the examples' knobs set, held in a store: the password's length and
 * its character sets. Every example of the package reads the same slice.
 */

import type { ExampleSlice } from "z-packages-example-helper";
import { PasswordGen } from "../../../../src/index.js";

/** The generator's options the examples' knobs set. */
export interface PasswordGenSettings {
  readonly length: number;
  /** The character sets, each by its letter, such as "luns". */
  readonly sets: string;
}

/** The password generator's slice of example state: its settings, and how they are set. */
export interface PasswordGenSlice {
  readonly passwordGen: PasswordGenSettings;
  /** Sets any of the settings, leaving the others as they are. */
  setPasswordGen(settings: Partial<PasswordGenSettings>): void;
}

/** Makes the password generator's slice, starting at the package's own defaults. */
export const createPasswordGenSlice: ExampleSlice<PasswordGenSlice> = (set) => ({
  passwordGen: { length: PasswordGen.default_length, sets: PasswordGen.default_sets },
  setPasswordGen: (settings) =>
    set((state) => {
      Object.assign(state.passwordGen, settings);
    }),
});
