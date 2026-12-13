/**
 * ─ Drawn by pixi.js ─
 *
 * The cameras over a pixi.js stage: nothing of the package knows pixi,
 * so each camera is written to a function that places a container. The
 * view is listened to and looked after as in the other examples, with
 * the knob panel above; stopping destroys the pixi.js application.
 */

import { Application } from "pixi.js";
import { runExample } from "z-packages-example-helper";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import { pixiScene } from "./pixi-scene.js";
// #region snippet
import {
  browserClock,
  Camera,
  DepthCamera,
  layerCamera,
  listenTo,
  lookAfter,
  writeTo,
} from "../../src/index.js";

// #endregion

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

/**
 * Starts the cameras over a pixi.js application that is ready, and returns what stops them.
 */
function startOn(app: Application, view: HTMLElement, knobs: HTMLElement): () => void {
  const scene = pixiScene(app.stage);
  const size = () => ({ width: view.clientWidth, height: view.clientHeight });

  // #region snippet
  // A camera is written to a function, which places a pixi.js container: the flat world's by
  // the camera itself, and each layer of the deep one by the flat camera it is seen through.
  const clock = browserClock();
  const camera = new Camera(clock);
  const deepCamera = new DepthCamera(clock);
  const writers = [
    writeTo(camera, ({ x, y, zoom }) => {
      scene.world.position.set(x, y);
      scene.world.scale.set(zoom);
    }),
    writeTo(deepCamera, (state) => {
      for (const { depth, container } of scene.layers) {
        const seen = layerCamera(state, size(), depth, 0.05);
        container.visible = seen !== undefined;
        if (seen !== undefined) {
          container.position.set(seen.x, seen.y);
          container.scale.set(seen.zoom);
        }
      }
    }),
  ];
  // #endregion

  // The demo's knobs say how the view is listened to and looked after, and which camera shows.
  // A pixi.js stage is drawn one way only and holds no elements, so the knobs offer no choice of
  // drawing and nothing about presses on buttons.
  const demo = startDemo(view, knobs, camera, deepCamera, false);
  const show = (): void => {
    const isFlat = demo.shown() === camera;
    scene.world.renderable = isFlat;
    for (const layer of scene.layers) {
      layer.container.renderable = !isFlat;
    }
  };
  show();

  // #region snippet
  // The view that holds the pixi.js canvas is listened to for the camera on show, and each
  // camera's view is looked after as it opens and changes size.
  let stopListening = listenTo(view, demo.shown(), demo.listening);
  const stopLooking = [lookAfter(view, camera, demo.looking), lookAfter(view, deepCamera)];
  // #endregion
  demo.onShown(() => {
    show();
    stopListening();
    stopListening = listenTo(view, demo.shown(), demo.listening);
  });

  return () => {
    stopListening();
    for (const stop of [...stopLooking, ...writers]) {
      stop();
    }
    demo.stop();
  };
}

runExample(() => {
  markBare();
  const view = need<HTMLElement>("#view");
  const knobs = need<HTMLElement>(".knobs");
  const app = new Application();
  let stop: (() => void) | undefined;
  let isStopped = false;

  // pixi.js readies itself over a frame or two; an example stopped meanwhile starts nothing.
  const ready = app
    .init({ resizeTo: view, backgroundAlpha: 0, antialias: true, autoDensity: true })
    .then(() => {
      if (isStopped) {
        return;
      }
      view.append(app.canvas);
      // pixi.js sizes its canvas to the view when the window changes size; the view also changes
      // size by itself, as the page settles round it, so it is watched too.
      const sizing = new ResizeObserver(() => app.resize());
      sizing.observe(view);
      app.resize();
      const stopCameras = startOn(app, view, knobs);
      stop = () => {
        sizing.disconnect();
        stopCameras();
      };
    });

  return () => {
    isStopped = true;
    stop?.();
    // The application is destroyed once it has finished readying, with its canvas and its
    // WebGL context, so a page visited many times holds no more than one.
    void ready.then(
      () => {
        const { canvas } = app;
        app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true });
        // A browser keeps only so many WebGL contexts; this one is given back at once and not
        // left for the canvas to be collected.
        const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      },
      (error: unknown) => reportError(error)
    );
  };
});
