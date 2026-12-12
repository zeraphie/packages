/**
 * ─ A plain example ─
 *
 * The camera with no framework, over a canvas of a few boxes, or of
 * layers at different depths. The demo is started on the page's view
 * with the knob panel above it; stopping takes both away.
 */

import { runExample } from "z-internal-knobs";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import { ALL_BOXES } from "../shared/scene.js";
// #region snippet
import { fitToRect } from "../../src/index.js";

// #endregion

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

runExample(() => {
  markBare();
  const view = need<HTMLElement>("#view");

  // #region snippet
  // A camera is a plain value: here, the one that fits the demo's boxes into the view.
  const size = { width: view.clientWidth, height: view.clientHeight };
  const camera = fitToRect(size, ALL_BOXES, { padding: 32 });
  // #endregion

  return startDemo(view, need<HTMLElement>(".knobs"), camera);
});
