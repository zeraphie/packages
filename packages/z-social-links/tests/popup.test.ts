import { expect, test } from "bun:test";

import { popupFeatures } from "../src/popup.js";

test("places the popup near the middle of the screen, with no bars", () => {
  expect(popupFeatures({ availWidth: 1500, availHeight: 900 })).toBe(
    "width=550,height=420,top=200,left=500,location=0,menubar=0,toolbar=0,status=0,scrollbars=1,resizable=1"
  );
});
