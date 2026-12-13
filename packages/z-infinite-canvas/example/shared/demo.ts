/**
 * ─ The demo's wiring ─
 *
 * What every example runs once it has a view to show the canvas in,
 * whatever drew it: the package's two cameras over their worlds, set
 * up from the settings its store holds, with the knob panel to change
 * their options and send them places. The panel goes in the place the
 * example gives, or beside the example where the page offers a knob home.
 */

import { KnobPanel } from "z-internal-knobs";
import { exampleStore } from "z-packages-example-helper";
import {
  Camera,
  DepthCamera,
  writeTo,
  type CameraOptions,
  type CoastOptions,
  type DepthCameraOptions,
  type ListenConfig,
  type LookAfterConfig,
  type PressDetail,
} from "../../src/index.js";
import { demoButtons, knobGroups, type DemoActions } from "./knobs.js";
import { ALL_BOXES, BOXES } from "./scene.js";
import { createInfiniteCanvasSlice, type Settings } from "./state/slices/infinite-canvas.js";

// How the knobs' carry-on reads as the cameras' option: none, or one way of slowing with its number.
function coastOf({ slowing, smoothMs, friction }: Settings["coast"]): CoastOptions | undefined {
  if (slowing === "off") {
    return undefined;
  }
  return slowing === "spring" ? { slowing, smoothMs } : { slowing, friction };
}

/**
 * The flat camera's options, read from the settings held in the store each time the camera reads
 * them, so a knob takes hold at once.
 */
function flatOptions(settings: () => Settings): CameraOptions {
  return {
    get limits() {
      return settings().limits;
    },
    get wheel() {
      return settings().wheel;
    },
    get coast() {
      return coastOf(settings().coast);
    },
    get glide() {
      return settings().glide;
    },
    get fit() {
      const { padding, isCapped, most, isFloored, least, whenTooBig } = settings().fit;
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
      return settings().zoomStep;
    },
  };
}

/** The depth camera's options, read from the settings held in the store the same way. */
function depthOptions(settings: () => Settings): DepthCameraOptions {
  return {
    get travelRange() {
      return settings().travelRange;
    },
    get wheel() {
      return settings().wheel;
    },
    get coast() {
      return coastOf(settings().coast);
    },
    get zoomStep() {
      return settings().zoomStep;
    },
  };
}

/** The demo once started: what its knobs say of listening and looking after, and how to stop it. */
export interface Demo {
  /** How the view is listened to, as the knobs have it now. */
  readonly listening: ListenConfig;
  /** How the flat camera's view is looked after, as the knobs have it now. */
  readonly looking: LookAfterConfig;
  /** The camera the knobs have on show. */
  readonly shown: () => Camera | DepthCamera;
  /** Hears each time the knobs put the other camera on show. */
  onShown(heard: () => void): void;
  /** Takes the panel and the demo's own parts away. */
  stop(): void;
}

/**
 * Starts the demo on a view and its two cameras, with its knobs in a place: the cameras take
 * their options from the knobs, and the panel reads the cameras. What the knobs say of listening
 * and looking after is handed back, for the example to listen and look after by.
 *
 * @param hasElements - Whether the worlds are elements of the page; a canvas drawn some other way has no choice of drawing, and no button for a press to land on.
 */
export function startDemo(
  view: HTMLElement,
  place: Element,
  camera: Camera,
  deepCamera: DepthCamera,
  hasElements = true
): Demo {
  const store = exampleStore(createInfiniteCanvasSlice);
  const settings = (): Settings => store.getState().infiniteCanvas;
  const size = () => ({ width: view.clientWidth, height: view.clientHeight });
  // What is drawn before the panel is made must not need it.
  const made: { panel?: KnobPanel } = {};
  camera.options = flatOptions(settings);
  deepCamera.options = depthOptions(settings);
  const readers = [
    writeTo(camera, () => made.panel?.read()),
    writeTo(deepCamera, () => made.panel?.read()),
  ];
  // Which world shows, and which drawing of the flat one, is the view's own state.
  function draw(): void {
    view.dataset["kind"] = settings().kind;
    view.dataset["drawsTo"] = settings().drawsTo;
    made.panel?.read();
  }

  const fixed = (value: number, places: number): string => value.toFixed(places);
  let lastTap = "none yet";
  let isLost = false;
  const shownHeard: (() => void)[] = [];
  const actions: DemoActions = {
    kindChanged: () => {
      camera.hold();
      deepCamera.hold();
      for (const heard of shownHeard) {
        heard();
      }
      draw();
    },
    fitAll: () => camera.fit(size(), ALL_BOXES),
    fitOne: () => camera.fit(size(), BOXES.C),
    intoView: () => camera.bringIntoView(size(), BOXES.F),
    centre: () => camera.centreOn({ x: 80, y: 50 }, size()),
    zoomIn: () => (settings().kind === "flat" ? camera : deepCamera).zoomBy(1, size()),
    zoomOut: () => (settings().kind === "flat" ? camera : deepCamera).zoomBy(-1, size()),
    drawsToChanged: draw,
    reset: () => made.panel?.reset(),
    home: () => {
      deepCamera.hold();
      deepCamera.set({ x: 0, y: 0, travel: 0 });
    },
    tap: () => lastTap,
    content: () => (isLost ? "No" : "Yes"),
    read: () => {
      if (settings().kind === "flat") {
        const { x, y, zoom } = camera.current;
        return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, zoom ${fixed(zoom, 2)}`;
      }
      const { x, y, travel } = deepCamera.current;
      return `x ${fixed(x, 0)}, y ${fixed(y, 0)}, travel ${fixed(travel, 2)}`;
    },
  };

  // The listening reads the knobs' settings afresh at each use.
  const told = (name: string, tap: PressDetail): void => {
    lastTap = `${name} at ${fixed(tap.at.x, 0)}, ${fixed(tap.at.y, 0)}`;
    made.panel?.read();
  };
  const listening: ListenConfig = {
    get press() {
      return settings().press;
    },
    get pinch() {
      return settings().pinch;
    },
    get dragEnds() {
      return settings().dragEnds;
    },
    get keys() {
      return settings().keys.isOn ? { panPx: settings().keys.panPx } : undefined;
    },
    onTap: (tap) => told("Tap", tap),
    onDoubleTap: (tap) => told("Double tap", tap),
    onWhole: () => {
      if (settings().kind === "flat") {
        actions.fitAll();
      } else {
        actions.home();
      }
    },
  };
  // Keys go to whatever has the focus, so the view must be able to take it.
  view.tabIndex = 0;
  draw();

  // The view opens on the boxes until the camera is first moved, keeps the point the knobs name
  // when it changes size, and says when the boxes are out of view: then a way back shows.
  const back = document.createElement("button");
  back.type = "button";
  back.className = "lost";
  back.textContent = "Back to the boxes";
  back.addEventListener("click", actions.fitAll);
  view.append(back);
  const looking: LookAfterConfig = {
    opening: (viewSize) => camera.fitted(viewSize, ALL_BOXES),
    get resizeKeeps() {
      return settings().resizeKeeps;
    },
    get lostAfterMs() {
      return settings().lostAfterMs;
    },
    content: () => ALL_BOXES,
    onLost: (lost) => {
      isLost = lost;
      view.toggleAttribute("data-lost", lost);
      made.panel?.read();
    },
  };

  // The panel is made last: it hands each kept value to its knob as it is made, and a knob may
  // then call on anything above.
  made.panel = new KnobPanel({
    name: "z-infinite-canvas",
    actions: demoButtons(actions),
    groups: knobGroups(store, actions, hasElements),
  });
  made.panel.show(place);

  return {
    listening,
    looking,
    shown: () => (settings().kind === "flat" ? camera : deepCamera),
    onShown: (heard) => {
      shownHeard.push(heard);
    },
    stop: () => {
      back.remove();
      camera.hold();
      deepCamera.hold();
      for (const stop of readers) {
        stop();
      }
      made.panel?.remove();
    },
  };
}
