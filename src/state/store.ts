/**
 * ─ The explorer's store ─
 *
 * One store for the settings of every package's examples, made of a slice
 * from each package that has knobs to set. The explorer offers it to the
 * examples it runs, so what is set on one of a package's examples is still
 * set on the next. Each slice is the package's own, written beside its
 * examples, since an example run alone makes a store from the same slice.
 */

import {
  createApiReaderSlice,
  type ApiReaderSlice,
} from "../../packages/api-reader/example/shared/state/slices/api-reader.js";
import {
  createKnobsSlice,
  type KnobsSlice,
} from "../../packages/knobs/example/shared/state/slices/knobs.js";
import {
  createBrowserSnifferSlice,
  type BrowserSnifferSlice,
} from "../../packages/z-browser-sniffer/example/shared/state/slices/browser-sniffer.js";
import {
  createInfiniteCanvasSlice,
  type InfiniteCanvasSlice,
} from "../../packages/z-infinite-canvas/example/shared/state/slices/infinite-canvas.js";
// The example helper is not a dependency of the site, which takes its file from the repo.
import {
  createExampleStore,
  type ExampleSlice,
  type ExampleStore,
} from "../../packages/z-packages-example-helper/src/store.js";
import {
  createPageTurnerSlice,
  type PageTurnerSlice,
} from "../../packages/z-page-turner/example/shared/state/slices/page-turner.js";
import {
  createPasswordGenSlice,
  type PasswordGenSlice,
} from "../../packages/z-password-gen/example/shared/state/slices/password-gen.js";

/** What the explorer holds of every package's examples: each package's slice, side by side. */
export type ExplorerState = ApiReaderSlice &
  KnobsSlice &
  BrowserSnifferSlice &
  InfiniteCanvasSlice &
  PageTurnerSlice &
  PasswordGenSlice;

/** The explorer's store: every package's slice, read and subscribed to as an example's own is. */
export type ExplorerStore = ExampleStore<ExplorerState>;

// What a slice of the explorer's store is made with.
type Making = Parameters<ExampleSlice<ExplorerState>>;

// A package's slice made inside the explorer's store. A slice is written against its own state
// alone, since it cannot name the explorer's; the store holds it whole, so its actions fit.
function part<T>(create: ExampleSlice<T>, making: Making): T {
  return create(...(making as unknown as Parameters<ExampleSlice<T>>));
}

/** Makes the explorer's store, every package's slice at its start. */
export function createExplorerStore(): ExplorerStore {
  return createExampleStore<ExplorerState>((...making) => ({
    ...part(createApiReaderSlice, making),
    ...part(createKnobsSlice, making),
    ...part(createBrowserSnifferSlice, making),
    ...part(createInfiniteCanvasSlice, making),
    ...part(createPageTurnerSlice, making),
    ...part(createPasswordGenSlice, making),
  }));
}
