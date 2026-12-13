import { describe, expect, test } from "bun:test";
import { createExampleStore } from "z-packages-example-helper";

import { TAG_KINDS } from "../../../../../example/plain/source.js";
import { createApiReaderSlice } from "../../../../../example/shared/state/slices/api-reader.js";

describe("the reader example's slice", () => {
  test("starts with every kind of tag kept", () => {
    const { tags } = createExampleStore(createApiReaderSlice).getState().apiReader;
    expect(TAG_KINDS.map((kind) => tags[kind])).toEqual(TAG_KINDS.map(() => true));
  });

  test("takes one kind of tag out, and leaves the others kept", () => {
    const store = createExampleStore(createApiReaderSlice);
    store.getState().setApiReaderTag("fires", false);
    const { tags } = store.getState().apiReader;
    expect(TAG_KINDS.filter((kind) => tags[kind])).toEqual([
      "default",
      "example",
      "throws",
      "param",
    ]);
  });
});
