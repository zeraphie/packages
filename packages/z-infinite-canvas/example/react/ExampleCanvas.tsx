/**
 * ─ The canvas, in React ─
 *
 * The cameras used from React: the component draws the view, and in an
 * effect once the view is on the page makes the cameras, writes them to
 * the worlds, listens to the view and looks after it, with the knob
 * panel above; the cleanup takes all of it down. The worlds are built
 * by the shared scenes, since the cameras move them, not React.
 */

import { useLayoutEffect, useRef, type ReactElement } from "react";
import { startDemo } from "../shared/demo.js";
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

/** A canvas in a React component, moved by the package's cameras, with the knob panel above it. */
// #region snippet
export function ExampleCanvas(): ReactElement {
  const viewRef = useRef<HTMLDivElement>(null);
  // #endregion
  const knobs = useRef<HTMLDivElement>(null);
  // #region snippet

  // A layout effect, so the cameras let go of the view before React takes it away.
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (view === null) {
      return undefined;
    }
    const clock = browserClock();
    const camera = new Camera(clock);
    const deepCamera = new DepthCamera(clock);
    // #endregion
    const flat = flatScene(view);
    const deep = depthScene(view);
    const size = () => ({ width: view.clientWidth, height: view.clientHeight });
    const demo = startDemo(view, knobs.current ?? document.body, camera, deepCamera);
    // #region snippet
    // Each camera is written to whatever holds its world, the view is listened to for the
    // camera on show, and each camera's view is looked after as it opens and changes size.
    let stopListening = listenTo(view, demo.shown(), demo.listening);
    const stops = [
      writeToElement(camera, flat.world),
      writeToSvg(camera, flat.group),
      ...deep.layers.map(({ depth, element }) =>
        writeToLayer(deepCamera, element, { depth, view: size, nearest: 0.05 })
      ),
      lookAfter(view, camera, demo.looking),
      lookAfter(view, deepCamera),
    ];
    // #endregion
    demo.onShown(() => {
      stopListening();
      stopListening = listenTo(view, demo.shown(), demo.listening);
    });
    // #region snippet
    return () => {
      stopListening();
      for (const stop of stops) {
        stop();
      }
      // #endregion
      demo.stop();
      flat.remove();
      deep.remove();
      // #region snippet
    };
  }, []);

  return (
    <div className="demo">
      <div className="knobs" ref={knobs} />
      <div className="view" id="view" ref={viewRef} />
    </div>
  );
}
// #endregion
