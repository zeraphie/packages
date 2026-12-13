/**
 * ─ The page turner's settings ─
 *
 * What the examples' knobs set, held in a store: the turn's shape, its
 * time, and the gap between fanned leaves. Every example of the package
 * reads the same slice, so on a page that offers one store for them all, a
 * value set on one example is still set on the others.
 */

import type { ExampleSlice } from "z-packages-example-helper";
import { PageTurner, type PageTurnerTurnAnimation } from "../../../../src/index.js";

/** The page turner's options the examples' knobs set. */
export type PageTurnerSettings = Pick<PageTurnerTurnAnimation, "shape" | "duration" | "fanGap">;

/** The page turner's slice of example state: its settings, and how they are set. */
export interface PageTurnerSlice {
  readonly pageTurner: PageTurnerSettings;
  /** Sets any of the settings, leaving the others as they are. */
  setPageTurner(settings: Partial<PageTurnerSettings>): void;
}

/** Makes the page turner's slice, starting at the package's own defaults. */
export const createPageTurnerSlice: ExampleSlice<PageTurnerSlice> = (set) => {
  const { shape, duration, fanGap } = PageTurner.defaults.turnAnimation;
  return {
    pageTurner: { shape, duration, fanGap },
    setPageTurner: (settings) =>
      set((state) => {
        Object.assign(state.pageTurner, settings);
      }),
  };
};
