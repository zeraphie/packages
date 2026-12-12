/**
 * ─ The demo's wiring ─
 *
 * What every example runs once it has a view to show the canvas in,
 * whatever drew it: a camera of either kind over its world, moved by
 * the package's own maths, with the knob panel to set its options and
 * send it places. The panel goes in the place the example gives, or
 * beside the example where the page offers a knob home.
 */

import { KnobPanel } from "z-internal-knobs";
import {
  bringIntoView,
  centredOn,
  fitToRect,
  glide,
  pan,
  panDepth,
  travelForZoom,
  travelToward,
  wheelIntent,
  wheelZoomFactor,
  zoomAbout,
  type CameraState,
  type CoastOptions,
  type DepthState,
  type Point,
} from "../../src/index.js";
import { listenByHand } from "./hand-wiring.js";
import { demoButtons, knobGroups, startingSettings, type DemoActions } from "./knobs.js";
import { ALL_BOXES, BOXES, depthScene, flatScene } from "./scene.js";

/**
 * Starts the demo in a view, with its knobs in a place and the flat camera where it is given,
 * and returns what stops it: the canvas and the panel gone, every listener with them.
 */
export function startDemo(view: HTMLElement, place: Element, start: CameraState): () => void {
  const settings = startingSettings();
  const stopping = new AbortController();
  const frame = (callback: (time: number) => void): number => requestAnimationFrame(callback);
  const size = () => ({ width: view.clientWidth, height: view.clientHeight });
  const flat = flatScene(view);
  const deep = depthScene(view);
  let stopGlide = (): void => {};
  // The panel hands a kept value to its knob as it is made, and a knob may draw: so the drawing
  // must not need the panel until there is one.
  const made: { panel?: KnobPanel } = {};
  let deepCamera: DepthState = { x: 0, y: 0, travel: 0 };

  const fitOptions = () => ({
    padding: settings.fit.padding,
    most: settings.fit.isCapped ? settings.fit.most : Number.POSITIVE_INFINITY,
    least: settings.fit.isFloored ? settings.fit.least : 0,
    whenTooBig: settings.fit.whenTooBig,
    limits: settings.limits,
  });
  // What a glide moves: it says where the flat camera is, and is told where to be.
  const camera = {
    current: start,
    set(state: CameraState): void {
      this.current = state;
      draw();
    },
  };
  const glideTo = (to: CameraState): void => {
    stopGlide();
    stopGlide = glide(camera, to, size(), settings.glide, frame);
  };
  function draw(): void {
    const isFlat = settings.kind === "flat";
    view.dataset["kind"] = settings.kind;
    for (const element of view.querySelectorAll<HTMLElement>(".world")) {
      element.hidden = !isFlat;
    }
    if (isFlat) {
      flat.show(camera.current);
    }
    deep.show(deepCamera, size());
    for (const element of view.querySelectorAll<HTMLElement>(".layer")) {
      element.hidden = isFlat || element.hidden;
    }
    made.panel?.read();
  }

  const coast = (): CoastOptions | undefined => {
    const { slowing, smoothMs, friction } = settings.coast;
    if (slowing === "off") {
      return undefined;
    }
    return slowing === "spring" ? { slowing, smoothMs } : { slowing, friction };
  };
  const towards = (anchor: Point, factor: number): void => {
    deepCamera = travelToward(
      deepCamera,
      size(),
      anchor,
      travelForZoom(factor),
      settings.travelRange
    );
  };

  const actions: DemoActions = {
    kindChanged: () => {
      stopGlide();
      draw();
    },
    fitAll: () => glideTo(fitToRect(size(), ALL_BOXES, fitOptions())),
    fitOne: () => glideTo(fitToRect(size(), BOXES.C, fitOptions())),
    intoView: () => glideTo(bringIntoView(camera.current, size(), BOXES.F, { margin: 16 })),
    centre: () => glideTo(centredOn({ x: 80, y: 50 }, camera.current.zoom, size())),
    reset: () => made.panel?.reset(),
    home: () => {
      deepCamera = { x: 0, y: 0, travel: 0 };
      draw();
    },
    read: () => {
      const fixed = (value: number, places: number): string => value.toFixed(places);
      if (settings.kind === "flat") {
        const { x, y, zoom } = camera.current;
        return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, zoom ${fixed(zoom, 2)}`;
      }
      const { x, y, travel } = deepCamera;
      return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, travel ${fixed(travel, 2)}`;
    },
  };
  made.panel = new KnobPanel({
    name: "z-infinite-canvas",
    actions: demoButtons(actions),
    groups: knobGroups(settings, actions),
  });
  made.panel.show(place);

  listenByHand(
    view,
    {
      panButtons: () => settings.press.panButtons,
      dragAfterPx: () => settings.press.dragAfterPx,
      coast,
      held: () => stopGlide(),
      drag: (dx, dy) => {
        if (settings.kind === "flat") {
          camera.set(pan(camera.current, dx, dy));
        } else {
          deepCamera = panDepth(deepCamera, dx, dy);
          draw();
        }
      },
      pinch: (step) => {
        if (settings.kind === "flat") {
          const moved = pan(camera.current, step.dx, step.dy);
          camera.set(zoomAbout(moved, step.anchor, step.factor, settings.limits));
        } else {
          deepCamera = panDepth(deepCamera, step.dx, step.dy);
          towards(step.anchor, step.factor);
          draw();
        }
      },
      wheel: (event, at) => {
        const intent = wheelIntent(event, size(), settings.wheel);
        if (intent.kind === "zoom" && settings.kind === "flat") {
          camera.set(zoomAbout(camera.current, at, intent.factor, settings.limits));
        } else if (intent.kind === "zoom") {
          towards(at, wheelZoomFactor(event.deltaY, settings.wheel));
          draw();
        } else if (intent.kind === "pan" && settings.kind === "flat") {
          camera.set(pan(camera.current, intent.dx, intent.dy));
        } else if (intent.kind === "pan") {
          deepCamera = panDepth(deepCamera, intent.dx, intent.dy);
          draw();
        }
        return intent.kind !== "none";
      },
    },
    frame,
    stopping.signal
  );
  draw();

  // Until the camera is first moved it keeps the boxes fitted, whatever size the view turns out to be.
  let fitted = start;
  const resizing = new ResizeObserver(() => {
    if (camera.current === start || camera.current === fitted) {
      fitted = fitToRect(size(), ALL_BOXES, fitOptions());
      camera.set(fitted);
    }
  });
  resizing.observe(view);

  return () => {
    resizing.disconnect();
    stopGlide();
    stopping.abort();
    made.panel?.remove();
    flat.remove();
    deep.remove();
  };
}
