/**
 * ─ The React example's entry ─
 *
 * Draws the password into the page, under StrictMode, whose double mount
 * checks that the demo lets go of its panel cleanly, and unmounts it when
 * the example stops.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { runExample } from "z-packages-example-helper";
import { Password } from "./Password.js";

runExample(() => {
  const root = document.querySelector("#root");
  if (root === null) {
    throw new Error("The React example has no #root to draw into.");
  }
  const app = createRoot(root);
  app.render(
    <StrictMode>
      <Password />
    </StrictMode>
  );
  return () => app.unmount();
});
