import { expect, test } from "bun:test";

import { keyIntent } from "../src/index.js";

test("reads the reading keys", () => {
  expect(keyIntent("ArrowRight", false)).toBe("forward");
  expect(keyIntent("PageDown", false)).toBe("forward");
  expect(keyIntent(" ", false)).toBe("forward");
  expect(keyIntent(" ", true)).toBe("back");
  expect(keyIntent("ArrowLeft", false)).toBe("back");
  expect(keyIntent("PageUp", true)).toBe("back");
  expect(keyIntent("Home", false)).toBe("home");
  expect(keyIntent("End", true)).toBe("end");
});

test("ignores every other key", () => {
  expect(keyIntent("a", false)).toBeNull();
  expect(keyIntent("ArrowDown", false)).toBeNull();
});
