/**
 * ─ A plain example ─
 *
 * The camera with no framework, over a canvas of a few boxes, or of
 * layers at different depths. The demo is started on the page's view
 * with the knob panel above it; stopping takes both away.
 */

import { runExample } from "z-packages-example-helper";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import { depthScene, flatScene } from "../shared/scene.js";
// #region snippet
import {
  browserClock,
  Camera,
  DepthCamera,
  listenTo,
  lookAfter,
  writeToElement,
  writeToLayer,
  writeToSvg,
} from "../../src/index.js";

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
  const flat = flatScene(view);
  const deep = depthScene(view);
  const size = () => ({ width: view.clientWidth, height: view.clientHeight });

  // #region snippet
  // A camera holds where a view looks, and is written to whatever holds the world: here an
  // element and an SVG group for the flat one, and an element a layer for the deep one.
  const clock = browserClock();
  const camera = new Camera(clock);
  const deepCamera = new DepthCamera(clock);
  const writers = [
    writeToElement(camera, flat.world),
    writeToSvg(camera, flat.group),
    ...deep.layers.map(({ depth, element }) =>
      writeToLayer(deepCamera, element, { depth, view: size, nearest: 0.05 })
    ),
  ];
  // #endregion

  // The demo's knobs say how the view is listened to and looked after, and which camera shows.
  const demo = startDemo(view, need<HTMLElement>(".knobs"), camera, deepCamera);

  // #region snippet
  // The view is listened to for the camera on show: its presses, scrolls and keys move it. And
  // each camera's view is looked after as it opens and changes size.
  let stopListening = listenTo(view, demo.shown(), demo.listening);
  const stopLooking = [lookAfter(view, camera, demo.looking), lookAfter(view, deepCamera)];
  // #endregion
  demo.onShown(() => {
    stopListening();
    stopListening = listenTo(view, demo.shown(), demo.listening);
  });

  return () => {
    stopListening();
    for (const stop of [...stopLooking, ...writers]) {
      stop();
    }
    demo.stop();
    flat.remove();
    deep.remove();
  };
});
