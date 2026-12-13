/**
 * ─ The reader example's settings ─
 *
 * What the example's toggles set, held in a store: which kinds of tag are
 * kept in the lamp's doc comments.
 */

import type { ExampleSlice } from "z-packages-example-helper";
import { TAG_KINDS, type TagKind } from "../../../plain/source.js";

/** The reader example's slice of example state: the tags kept, and how one is kept or taken out. */
export interface ApiReaderSlice {
  readonly apiReader: {
    /** Whether each kind of tag is kept in the source. */
    readonly tags: Readonly<Record<TagKind, boolean>>;
  };
  /** Keeps one kind of tag in the source, or takes it out. */
  setApiReaderTag(kind: TagKind, isKept: boolean): void;
}

/** Makes the reader example's slice, starting with every kind of tag kept. */
export const createApiReaderSlice: ExampleSlice<ApiReaderSlice> = (set) => ({
  apiReader: {
    tags: Object.fromEntries(TAG_KINDS.map((kind) => [kind, true])) as Record<TagKind, boolean>,
  },
  setApiReaderTag: (kind, isKept) =>
    set((state) => {
      state.apiReader.tags[kind] = isKept;
    }),
});
