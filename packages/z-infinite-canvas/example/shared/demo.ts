/**
 * ─ The demo's wiring ─
 *
 * What every example runs once it has a view to show the canvas in,
 * whatever drew it: the package's two cameras over their worlds, set
 * up from the knobs, with the knob panel to change their options and
 * send them places. The panel goes in the place the example gives, or
 * beside the example where the page offers a knob home.
 */

import { KnobPanel } from "z-internal-knobs";
import {
  Camera,
  DepthCamera,
  type CameraClock,
  type CameraOptions,
  type CameraState,
  type CoastOptions,
  type DepthCameraOptions,
} from "../../src/index.js";
import { listenByHand } from "./hand-wiring.js";
import {
  demoButtons,
  knobGroups,
  startingSettings,
  type DemoActions,
  type Settings,
} from "./knobs.js";
import { ALL_BOXES, BOXES, depthScene, flatScene } from "./scene.js";

// How the knobs' carry-on reads as the cameras' option: none, or one way of slowing with its number.
function coastOf({ slowing, smoothMs, friction }: Settings["coast"]): CoastOptions | undefined {
  if (slowing === "off") {
    return undefined;
  }
  return slowing === "spring" ? { slowing, smoothMs } : { slowing, friction };
}

/**
 * The flat camera's options, read from the knobs' settings each time the camera reads them, so a
 * knob takes hold at once.
 */
function flatOptions(settings: Settings): CameraOptions {
  return {
    get limits() {
      return settings.limits;
    },
    get wheel() {
      return settings.wheel;
    },
    get coast() {
      return coastOf(settings.coast);
    },
    get glide() {
      return settings.glide;
    },
    get fit() {
      const { padding, isCapped, most, isFloored, least, whenTooBig } = settings.fit;
      return {
        padding,
        most: isCapped ? most : Number.POSITIVE_INFINITY,
        least: isFloored ? least : 0,
        whenTooBig,
      };
    },
    get intoView() {
      return { margin: 16 };
    },
    get zoomStep() {
      return settings.zoomStep;
    },
  };
}

/** The depth camera's options, read from the knobs' settings the same way. */
function depthOptions(settings: Settings): DepthCameraOptions {
  return {
    get travelRange() {
      return settings.travelRange;
    },
    get wheel() {
      return settings.wheel;
    },
    get coast() {
      return coastOf(settings.coast);
    },
  };
}

/**
 * Starts the demo in a view, with its knobs in a place and the flat camera where it is given,
 * and returns what stops it: the canvas and the panel gone, every listener with them.
 */
export function startDemo(view: HTMLElement, place: Element, start: CameraState): () => void {
  const settings = startingSettings();
  const stopping = new AbortController();
  const size = () => ({ width: view.clientWidth, height: view.clientHeight });
  const flat = flatScene(view);
  const deep = depthScene(view);
  // The panel hands a kept value to its knob as it is made, and a knob may draw: so the drawing
  // must not need the panel until there is one.
  const made: { panel?: KnobPanel } = {};
  // The cameras name no browser: the page hands them its frames, and whether less motion is asked for.
  const clock: CameraClock = {
    frame: (callback) => requestAnimationFrame(callback),
    isMotionReduced: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  const camera = new Camera(clock, flatOptions(settings), start);
  const deepCamera = new DepthCamera(clock, depthOptions(settings));
  camera.onChange(draw);
  deepCamera.onChange(draw);
  function draw(): void {
    const isFlat = settings.kind === "flat";
    view.dataset["kind"] = settings.kind;
    for (const element of view.querySelectorAll<HTMLElement>(".world")) {
      element.hidden = !isFlat;
    }
    if (isFlat) {
      flat.show(camera.current);
    }
    deep.show(deepCamera.current, size());
    for (const element of view.querySelectorAll<HTMLElement>(".layer")) {
      element.hidden = isFlat || element.hidden;
    }
    made.panel?.read();
  }

  const fixed = (value: number, places: number): string => value.toFixed(places);
  const actions: DemoActions = {
    kindChanged: () => {
      camera.hold();
      deepCamera.hold();
      draw();
    },
    fitAll: () => camera.fit(size(), ALL_BOXES),
    fitOne: () => camera.fit(size(), BOXES.C),
    intoView: () => camera.bringIntoView(size(), BOXES.F),
    centre: () => camera.centreOn({ x: 80, y: 50 }, size()),
    zoomIn: () => camera.zoomBy(1, size()),
    zoomOut: () => camera.zoomBy(-1, size()),
    reset: () => made.panel?.reset(),
    home: () => {
      deepCamera.hold();
      deepCamera.set({ x: 0, y: 0, travel: 0 });
    },
    read: () => {
      if (settings.kind === "flat") {
        const { x, y, zoom } = camera.current;
        return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, zoom ${fixed(zoom, 2)}`;
      }
      const { x, y, travel } = deepCamera.current;
      return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, travel ${fixed(travel, 2)}`;
    },
  };
  made.panel = new KnobPanel({
    name: "z-infinite-canvas",
    actions: demoButtons(actions),
    groups: knobGroups(settings, actions),
  });
  made.panel.show(place);

  // The camera the knobs have chosen takes each gesture.
  listenByHand(
    view,
    {
      panButtons: () => settings.press.panButtons,
      dragAfterPx: () => settings.press.dragAfterPx,
      held: () => (settings.kind === "flat" ? camera.hold() : deepCamera.hold()),
      released: (velocity) =>
        settings.kind === "flat" ? camera.release(velocity) : deepCamera.release(velocity),
      drag: (dx, dy) =>
        settings.kind === "flat" ? camera.panBy(dx, dy) : deepCamera.panBy(dx, dy),
      pinch: (step) =>
        settings.kind === "flat" ? camera.pinch(step) : deepCamera.pinch(step, size()),
      wheel: (event, at) =>
        settings.kind === "flat"
          ? camera.scroll(event, size(), at)
          : deepCamera.scroll(event, size(), at),
    },
    stopping.signal
  );
  draw();

  // Until the camera is first moved it keeps the boxes fitted, whatever size the view turns out to be.
  let fitted = start;
  const resizing = new ResizeObserver(() => {
    if (camera.current === start || camera.current === fitted) {
      fitted = camera.fitted(size(), ALL_BOXES);
      camera.set(fitted);
    }
  });
  resizing.observe(view);

  return () => {
    resizing.disconnect();
    camera.hold();
    deepCamera.hold();
    stopping.abort();
    made.panel?.remove();
    flat.remove();
    deep.remove();
  };
}
