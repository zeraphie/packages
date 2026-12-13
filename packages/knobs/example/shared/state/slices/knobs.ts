/**
 * ─ The beacon's look ─
 *
 * What the example's knobs set, held in a store: the beacon's shape,
 * colour, size and spin, and whether it rings.
 */

import type { ExampleSlice } from "z-packages-example-helper";

/** How the beacon looks. */
export interface BeaconLook {
  readonly shape: "hex" | "square";
  /** The colour's name, as the example lists them. */
  readonly colour: string;
  /** Its width, in pixels. */
  readonly size: number;
  /** How far it is turned, in degrees. */
  readonly spin: number;
  readonly isRinging: boolean;
}

/** The knobs example's slice of example state: the beacon's look, and how it is set. */
export interface KnobsSlice {
  readonly knobs: BeaconLook;
  /** Sets any part of the beacon's look, leaving the rest as it is. */
  setKnobs(look: Partial<BeaconLook>): void;
}

/** The look the beacon starts with, which the page's own styles draw. */
export const STARTING_LOOK: BeaconLook = {
  shape: "hex",
  colour: "blue",
  size: 96,
  spin: 0,
  isRinging: false,
};

/** Makes the knobs example's slice, at the look the beacon starts with. */
export const createKnobsSlice: ExampleSlice<KnobsSlice> = (set) => ({
  knobs: STARTING_LOOK,
  setKnobs: (look) =>
    set((state) => {
      Object.assign(state.knobs, look);
    }),
});
