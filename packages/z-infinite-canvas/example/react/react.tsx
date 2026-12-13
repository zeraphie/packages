/**
 * ─ The React example's entry ─
 *
 * Draws the canvas into the page, under StrictMode, whose double mount
 * checks that the cameras let go of the view cleanly, and unmounts it
 * when the example stops.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { runExample } from "z-packages-example-helper";
import { markBare } from "../shared/knobs.js";
import { ExampleCanvas } from "./ExampleCanvas.js";

runExample(() => {
  markBare();
  const root = document.querySelector("#root");
  if (root === null) {
    throw new Error("The React example has no #root to draw into.");
  }
  const app = createRoot(root);
  app.render(
    <StrictMode>
      <ExampleCanvas />
    </StrictMode>
  );
  return () => app.unmount();
});
