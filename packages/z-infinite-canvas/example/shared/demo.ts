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
  browserClock,
  Camera,
  DepthCamera,
  listenTo,
  lookAfter,
  writeTo,
  writeToElement,
  writeToLayer,
  writeToSvg,
  type CameraOptions,
  type CameraState,
  type CoastOptions,
  type DepthCameraOptions,
  type ListenConfig,
  type PressDetail,
} from "../../src/index.js";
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
    get zoomStep() {
      return settings.zoomStep;
    },
  };
}

/**
 * Starts the demo in a view, with its knobs in a place and the flat camera where it is given,
 * and returns what stops it: the canvas and the panel gone, every listener with them.
 */
export function startDemo(view: HTMLElement, place: Element, start: CameraState): () => void {
  const settings = startingSettings();
  const size = () => ({ width: view.clientWidth, height: view.clientHeight });
  const flat = flatScene(view);
  const deep = depthScene(view);
  // What is drawn before the panel is made must not need it.
  const made: { panel?: KnobPanel } = {};
  const clock = browserClock();
  const camera = new Camera(clock, flatOptions(settings), start);
  const deepCamera = new DepthCamera(clock, depthOptions(settings));
  // Each world is written to by its camera: the flat one as a DOM element and as an SVG group,
  // and each layer of the deep one at its own depth.
  const writers = [
    writeToElement(camera, flat.world),
    writeToSvg(camera, flat.group),
    ...deep.layers.map(({ depth, element }) =>
      writeToLayer(deepCamera, element, { depth, view: size, nearest: 0.05 })
    ),
    writeTo(camera, () => made.panel?.read()),
    writeTo(deepCamera, () => made.panel?.read()),
  ];
  // Which world shows, and which drawing of the flat one, is the view's own state.
  function draw(): void {
    view.dataset["kind"] = settings.kind;
    view.dataset["drawsTo"] = settings.drawsTo;
    made.panel?.read();
  }

  const fixed = (value: number, places: number): string => value.toFixed(places);
  let lastTap = "none yet";
  let isLost = false;
  const actions: DemoActions = {
    kindChanged: () => {
      camera.hold();
      deepCamera.hold();
      listen();
      draw();
    },
    fitAll: () => camera.fit(size(), ALL_BOXES),
    fitOne: () => camera.fit(size(), BOXES.C),
    intoView: () => camera.bringIntoView(size(), BOXES.F),
    centre: () => camera.centreOn({ x: 80, y: 50 }, size()),
    zoomIn: () => (settings.kind === "flat" ? camera : deepCamera).zoomBy(1, size()),
    zoomOut: () => (settings.kind === "flat" ? camera : deepCamera).zoomBy(-1, size()),
    drawsToChanged: draw,
    reset: () => made.panel?.reset(),
    home: () => {
      deepCamera.hold();
      deepCamera.set({ x: 0, y: 0, travel: 0 });
    },
    tap: () => lastTap,
    content: () => (isLost ? "No" : "Yes"),
    read: () => {
      if (settings.kind === "flat") {
        const { x, y, zoom } = camera.current;
        return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, zoom ${fixed(zoom, 2)}`;
      }
      const { x, y, travel } = deepCamera.current;
      return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, travel ${fixed(travel, 2)}`;
    },
  };

  // The camera the knobs have chosen is the one listened for; the listening reads the knobs'
  // settings afresh at each use.
  const told = (name: string, tap: PressDetail): void => {
    lastTap = `${name} at ${fixed(tap.at.x, 0)}, ${fixed(tap.at.y, 0)}`;
    made.panel?.read();
  };
  const config: ListenConfig = {
    get press() {
      return settings.press;
    },
    get pinch() {
      return settings.pinch;
    },
    get dragEnds() {
      return settings.dragEnds;
    },
    get keys() {
      return settings.keys.isOn ? { panPx: settings.keys.panPx } : undefined;
    },
    onTap: (tap) => told("Tap", tap),
    onDoubleTap: (tap) => told("Double tap", tap),
    onWhole: () => {
      if (settings.kind === "flat") {
        actions.fitAll();
      } else {
        actions.home();
      }
    },
  };
  // Keys go to whatever has the focus, so the view must be able to take it.
  view.tabIndex = 0;
  let stopListening = (): void => {};
  function listen(): void {
    stopListening();
    stopListening = listenTo(view, settings.kind === "flat" ? camera : deepCamera, config);
  }
  listen();
  draw();

  // The view looks after itself: it opens on the boxes until the camera is first moved, keeps
  // the point the knobs name when it changes size, and says when the boxes are out of view.
  const back = document.createElement("button");
  back.type = "button";
  back.className = "lost";
  back.textContent = "Back to the boxes";
  back.addEventListener("click", actions.fitAll);
  view.append(back);
  const stopLooking = [
    lookAfter(view, camera, {
      opening: (viewSize) => camera.fitted(viewSize, ALL_BOXES),
      get resizeKeeps() {
        return settings.resizeKeeps;
      },
      get lostAfterMs() {
        return settings.lostAfterMs;
      },
      content: () => ALL_BOXES,
      onLost: (lost) => {
        isLost = lost;
        view.toggleAttribute("data-lost", lost);
        made.panel?.read();
      },
    }),
    lookAfter(view, deepCamera),
  ];

  // The panel is made last: it hands each kept value to its knob as it is made, and a knob may
  // then call on anything above.
  made.panel = new KnobPanel({
    name: "z-infinite-canvas",
    actions: demoButtons(actions),
    groups: knobGroups(settings, actions),
  });
  made.panel.show(place);

  return () => {
    for (const stop of stopLooking) {
      stop();
    }
    back.remove();
    camera.hold();
    deepCamera.hold();
    stopListening();
    for (const stop of writers) {
      stop();
    }
    made.panel?.remove();
    flat.remove();
    deep.remove();
  };
}
