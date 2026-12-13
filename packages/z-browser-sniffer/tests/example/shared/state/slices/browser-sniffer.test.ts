import { describe, expect, test } from "bun:test";
import { createExampleStore } from "z-packages-example-helper";

import { createBrowserSnifferSlice } from "../../../../../example/shared/state/slices/browser-sniffer.js";

describe("the sniffer's slice", () => {
  test("starts at the browser the example runs in", () => {
    expect(createExampleStore(createBrowserSnifferSlice).getState().browserSniffer).toEqual({
      userAgent: "",
    });
  });

  test("holds the user agent picked", () => {
    const store = createExampleStore(createBrowserSnifferSlice);
    store.getState().setBrowserSniffer("Mozilla/5.0 Firefox/133.0");
    expect(store.getState().browserSniffer.userAgent).toBe("Mozilla/5.0 Firefox/133.0");
  });
});
