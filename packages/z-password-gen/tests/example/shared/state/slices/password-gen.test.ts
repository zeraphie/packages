import { describe, expect, test } from "bun:test";
import { createExampleStore } from "z-packages-example-helper";

import { createPasswordGenSlice } from "../../../../../example/shared/state/slices/password-gen.js";
import { PasswordGen } from "../../../../../src/index.js";

describe("the password generator's slice", () => {
  test("starts at the package's own defaults", () => {
    expect(createExampleStore(createPasswordGenSlice).getState().passwordGen).toEqual({
      length: PasswordGen.default_length,
      sets: PasswordGen.default_sets,
    });
  });

  test("sets the settings it is given, and leaves the others", () => {
    const store = createExampleStore(createPasswordGenSlice);
    store.getState().setPasswordGen({ length: 32 });
    expect(store.getState().passwordGen).toEqual({ length: 32, sets: PasswordGen.default_sets });
  });
});
