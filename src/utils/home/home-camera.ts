/**
 * ─ The home page's camera ─
 *
 * The home page's world of hexes is looked at through a camera from
 * z-infinite-canvas: a drag pans it, Ctrl with a scroll and a pinch
 * zoom it, and a plain scroll is left to the page, which turns its
 * wheels with it. A press that stays put is still a click on the hex
 * under it. The view opens on all four levels where it is wide, and on
 * two where it is narrow, until it is first moved.
 */

import {
  browserClock,
  Camera,
  type CameraOptions,
  type Insets,
  listenTo,
  lookAfter,
  writeToElement,
} from "z-infinite-canvas";
import { HOME_RADIUS } from "./drawing.js";
import type { Level } from "./levels.js";
import { levelsOfPick, levelsRect, openingLevels } from "./view.js";

/**
 * What covers the view's edges: the site's header across the top and its footer along the
 * foot, each as tall as it is on this screen.
 */
function clearOf(home: HTMLElement): Insets {
  const heightOf = (selector: string): number =>
    home.ownerDocument.querySelector(selector)?.getBoundingClientRect().height ?? 0;
  return { top: heightOf(".site-bar"), bottom: heightOf(".site-foot") };
}

/** What the home page asks of its camera; everything else is left as the camera has it. */
function optionsOf(home: HTMLElement): CameraOptions {
  return {
    // No closer than twice the size it is drawn at, and no further out than all four levels on a phone.
    limits: { min: 0.25, max: 2 },
    // A plain scroll turns the home page's wheels, so only Ctrl with a scroll, or a trackpad's pinch, zooms.
    wheel: { mode: "zoom-with-ctrl", doublingPx: 100, eventMostPx: 20 },
    glide: { ms: 400 },
    // A wide view shows the levels at the size they are drawn, never larger. What covers the view
    // is read at each use, since the header is taller on a phone.
    get fit() {
      return { padding: 24, most: 1, clear: clearOf(home) };
    },
    get intoView() {
      return { margin: 24, clear: clearOf(home) };
    },
  };
}

/** The home page's camera, as the page's script uses it. */
export interface HomeCamera {
  /** How far across the world a point of the window is, counted from the home page's middle. */
  across(clientX: number): number;
  /** Glides the least that brings a pick's level and the one beside it into view. */
  bring(level: Level): void;
  /** Zooms a step in for 1, or out for -1, about the view's middle. */
  zoomBy(steps: number): void;
  /** Stops the camera: every listener gone, and the world as it was. */
  stop(): void;
}

/**
 * Starts the home page's camera.
 *
 * @param home - The element the home page shows in, which is listened to.
 * @param world - The element that holds the hexes and tethers, counted from the home page's middle, which the camera moves.
 */
export function startHomeCamera(home: HTMLElement, world: HTMLElement): HomeCamera {
  const size = () => ({ width: home.clientWidth, height: home.clientHeight });
  const start = size();
  const camera = new Camera(browserClock(), optionsOf(home), {
    x: start.width / 2,
    y: start.height / 2,
    zoom: 1,
  });
  const stops = [
    writeToElement(camera, world),
    listenTo(home, camera, {
      // A press that stays within a few pixels is a click on what is under it; one that moves
      // pans, from a hex as from empty space, and ends in no click.
      press: { dragAfterPx: 4, controls: "take", clickAfterDrag: "swallow" },
      pinch: "pan-and-zoom",
    }),
    lookAfter(home, camera, {
      opening: (view) => camera.fitted(view, levelsRect(openingLevels(view), HOME_RADIUS)),
      resizeKeeps: "centre",
    }),
  ];
  return {
    across: (clientX) => camera.toWorld({ x: clientX - home.getBoundingClientRect().left, y: 0 }).x,
    bring: (level) => camera.bringIntoView(size(), levelsRect(levelsOfPick(level), HOME_RADIUS)),
    zoomBy: (steps) => camera.zoomBy(steps, size()),
    stop: () => {
      camera.hold();
      for (const stop of stops) {
        stop();
      }
    },
  };
}
