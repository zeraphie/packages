/**
 * ─ An example's store ─
 *
 * A package's examples hold their settings in a zustand store, made from the
 * slice the package writes. A page that runs examples itself, as the explorer
 * does, offers one store that holds every package's slice, so a package's
 * examples share their settings from one page to the next. On its own page
 * an example finds none offered and makes a store of its own from its slice,
 * shared with nothing.
 */

import type { Draft } from "immer";
import { subscribeWithSelector } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { createStore, type Mutate, type StateCreator, type StoreApi } from "zustand/vanilla";

// An example store's middleware, outermost first: subscribing by selector, and immer's drafts.
type Middleware = [["zustand/subscribeWithSelector", never], ["zustand/immer", never]];

/** How a package's slice of example state is made: its fields and its actions, under immer. */
export type ExampleSlice<T> = StateCreator<T, Middleware, [], T>;

/** A draft of a slice's state, as an action is handed it under immer: the same shape, written in place. */
export type ExampleDraft<T> = Draft<T>;

/** A store an example reads its slice from, writes it through and subscribes to by selector. */
export type ExampleStore<T> = Mutate<StoreApi<T>, Middleware>;

// Kept on the global under a shared symbol, so a page and an example built apart still meet.
const STORE = Symbol.for("z-packages-example-helper:example-store");

interface WithStore {
  [STORE]?: unknown;
}

/** A store of an example's own, made from its package's slice. */
export function createExampleStore<T>(slice: ExampleSlice<T>): ExampleStore<T> {
  return createStore<T>()(subscribeWithSelector(immer(slice)));
}

/**
 * The store an example holds its settings in: the one the page offers, which holds the package's
 * slice among the others, or else a store of the example's own, made from the slice.
 */
export function exampleStore<T>(slice: ExampleSlice<T>): ExampleStore<T> {
  const offered = (globalThis as WithStore)[STORE];
  return offered === undefined ? createExampleStore(slice) : (offered as ExampleStore<T>);
}

/**
 * Offers a page's store to the examples it starts from now on. The store must hold the slice of
 * every package whose examples the page runs, since each is handed it in place of its own.
 */
export function offerExampleStore<T>(store: ExampleStore<T>): void {
  (globalThis as WithStore)[STORE] = store;
}
