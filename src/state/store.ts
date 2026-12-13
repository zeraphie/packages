/**
 * ─ The explorer's store ─
 *
 * One store for the settings of every package's examples, made of a slice
 * from each package that has knobs to set. The explorer offers it to the
 * examples it runs, so what is set on one of a package's examples is still
 * set on the next. Each slice is the package's own, written beside its
 * examples, since an example run alone makes a store from the same slice.
 * The store is kept in the browser from one visit to the next: each slice's
 * fields, never its actions.
 */

import { createJSONStorage, persist, subscribeWithSelector } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { createStore, type Mutate, type StoreApi } from "zustand/vanilla";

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
import type { ExampleSlice } from "../../packages/z-packages-example-helper/src/store.js";
import {
  createPageTurnerSlice,
  type PageTurnerSlice,
} from "../../packages/z-page-turner/example/shared/state/slices/page-turner.js";
import {
  createPasswordGenSlice,
  type PasswordGenSlice,
} from "../../packages/z-password-gen/example/shared/state/slices/password-gen.js";
import { clearEarlier, fitted, withEarlier, type KeptStorage } from "./kept.js";

/** What the explorer holds of every package's examples: each package's slice, side by side. */
export type ExplorerState = ApiReaderSlice &
  KnobsSlice &
  BrowserSnifferSlice &
  InfiniteCanvasSlice &
  PageTurnerSlice &
  PasswordGenSlice;

// The store's middleware, outermost first: subscribing by selector, persisting, and immer's drafts.
type Middleware = [
  ["zustand/subscribeWithSelector", never],
  ["zustand/persist", ExplorerState],
  ["zustand/immer", never],
];

/** The explorer's store: every package's slice, read and subscribed to as an example's own is. */
export type ExplorerStore = Mutate<StoreApi<ExplorerState>, Middleware>;

// The name the store is kept under, and the shape of what is kept, read back only if the same.
const KEPT_NAME = "explorer:examples";
const KEPT_VERSION = 1;

// A package's slice made inside the explorer's store. A slice is written against its own state
// alone, since it cannot name the explorer's; the store holds it whole, so its actions fit.
function part<T>(create: ExampleSlice<T>, making: readonly unknown[]): T {
  return create(...(making as unknown as Parameters<ExampleSlice<T>>));
}

/**
 * Makes the explorer's store: every package's slice at its start, with what the browser kept of
 * them laid over it. A browser that kept nothing of the store yet, but holds what the knob panels
 * kept before it, has that read in once.
 *
 * @param storage - Where the store is kept: the browser's localStorage when left out, and nowhere when the browser refuses it.
 */
export function createExplorerStore(storage?: KeptStorage): ExplorerStore {
  const kept = createJSONStorage<ExplorerState>(() => storage ?? localStorage);
  // A browser may refuse its storage, as a sandboxed frame does: then nothing is kept or read.
  const held = kept === undefined ? undefined : (storage ?? localStorage);
  const isFirst = held?.getItem(KEPT_NAME) === null;
  const store: ExplorerStore = createStore<ExplorerState>()(
    subscribeWithSelector(
      persist(
        immer((...making) => ({
          ...part(createApiReaderSlice, making),
          ...part(createKnobsSlice, making),
          ...part(createBrowserSnifferSlice, making),
          ...part(createInfiniteCanvasSlice, making),
          ...part(createPageTurnerSlice, making),
          ...part(createPasswordGenSlice, making),
        })),
        {
          // Written as JSON, so each slice's fields are kept and its actions are not.
          name: KEPT_NAME,
          version: KEPT_VERSION,
          storage: kept,
          merge: (was, held) => fitted(held, was),
        }
      )
    )
  );
  if (held !== undefined) {
    if (isFirst) {
      store.setState(withEarlier(store.getState(), held));
    }
    clearEarlier(held);
  }
  return store;
}
