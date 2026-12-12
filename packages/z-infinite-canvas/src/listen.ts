/**
 * ─ Listening to a page ─
 *
 * The one part of the package that names a browser. It listens on an
 * element for presses, scrolls and keys, and hands each to a camera as
 * the options say; every decision is made by the package's pure parts,
 * so this only binds. One call starts it and returns what stops it,
 * with every listener gone.
 */

import { Camera } from "./camera.js";
import { DepthCamera } from "./depth-camera.js";
import type { Point, ViewSize } from "./geometry.js";
import { keyIntent, type KeyOptions } from "./keys.js";
import type { CameraClock } from "./motion.js";
import { pinchAs, pinchStep, type PinchMode } from "./pinch.js";
import {
  CONTROLS,
  hasDragged,
  isDoubleTap,
  isTap,
  takesPress,
  tapToHold,
  type PressOptions,
  type Tap,
} from "./press.js";
import { PointerTrail } from "./trail.js";

/** A press or a tap as a caller is told of it. */
export interface PressDetail {
  /** Where it is, counted from the element's top left. */
  readonly at: Point;
  /** When, in milliseconds, as the event's time stamp has it. */
  readonly time: number;
  /** The pointer event's: "mouse", "touch" or "pen". */
  readonly pointerType: string;
  /** The pointer event's button: 0 the left, 1 the middle, 2 the right. */
  readonly button: number;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly metaKey: boolean;
  /** What it landed on. */
  readonly target: EventTarget | null;
}

/** A press a tool has taken before the camera: the tool hears the rest of it, and the camera none. */
export interface ClaimedPress {
  move?(event: PointerEvent): void;
  end?(event: PointerEvent): void;
  /** The press was lost: the browser took it back, or the listening stopped. */
  cancel?(): void;
}

/**
 * What ends a drag besides letting go: nothing; or the Escape key and the window losing the
 * focus, either of which stops the drag where it is, with no carrying on.
 */
export type DragEnds = "on-release" | "on-escape-or-blur";

/**
 * What the listening is set up with, read afresh at each use, so a change holds from then on.
 * Everything left out takes the value that does least.
 */
export interface ListenConfig {
  /**
   * How presses are told apart.
   *
   * @default {}
   */
  readonly press?: PressOptions;
  /**
   * What two fingers do.
   *
   * @default "none"
   */
  readonly pinch?: PinchMode;
  /**
   * What ends a drag besides letting go.
   *
   * @default "on-release"
   */
  readonly dragEnds?: DragEnds;
  /** How keys move the canvas while the element has the focus; left out, they do not. */
  readonly keys?: KeyOptions;
  /**
   * Offers a first press to a tool before the camera: the tool returns what hears the rest of
   * the press to take it, or nothing to leave it to the camera.
   */
  claim?(press: PressDetail): ClaimedPress | undefined;
  /** Told of a press let go where it went down. */
  onTap?(tap: PressDetail): void;
  /** Told of a tap that doubles the one before it, in place of a second tap. */
  onDoubleTap?(tap: PressDetail): void;
  /** Told when the 0 key asks for the whole of the content; left out, the key is the page's. */
  onWhole?(): void;
}

/** A clock from the browser: its animation frames, and whether it asks for less motion. */
export function browserClock(): CameraClock {
  return {
    frame: (callback) => requestAnimationFrame(callback),
    isMotionReduced: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

/** Where an event is, counted from an element's top left. */
function pointOn(element: Element, at: { clientX: number; clientY: number }): Point {
  const box = element.getBoundingClientRect();
  return { x: at.clientX - box.left, y: at.clientY - box.top };
}

/** Whether an event landed on a control inside an element, and not on the element itself. */
function isOnControl(view: Element, target: EventTarget | null): boolean {
  if (!(target instanceof Element) || target === view) {
    return false;
  }
  const control = target.closest(CONTROLS);
  return control !== null && control !== view && view.contains(control);
}

/**
 * Listens on an element and drives a camera of either kind by what it hears: presses pan and
 * pinch, a scroll goes to the camera's own scroll options, keys move it while the element has the
 * focus, and taps are told to the caller. While it listens the element takes touches itself
 * (`touch-action: none`), and carries `data-dragging` for as long as a drag lasts.
 *
 * @param view - The element the canvas shows in; for keys it must be able to take the focus.
 * @returns What stops the listening: every listener gone, and the element as it was.
 */
export function listenTo(
  view: HTMLElement,
  camera: Camera | DepthCamera,
  config: ListenConfig = {}
): () => void {
  const stopping = new AbortController();
  const { signal } = stopping;
  const pointers = new Map<number, Point>();
  const claimed = new Map<number, ClaimedPress>();
  const trail = new PointerTrail();
  let origin: Point | undefined;
  let isDragging = false;
  let hasPinched = false;
  let endedInDrag = false;
  let lastTap: Tap | undefined;

  const size = (): ViewSize => ({ width: view.clientWidth, height: view.clientHeight });
  const detailOf = (event: PointerEvent): PressDetail => ({
    at: pointOn(view, event),
    time: event.timeStamp,
    pointerType: event.pointerType,
    button: event.button,
    shiftKey: event.shiftKey,
    ctrlKey: event.ctrlKey,
    altKey: event.altKey,
    metaKey: event.metaKey,
    target: event.target,
  });

  // A finger on the element is the canvas's, not the browser's own scroll or zoom.
  const touchActionBefore = view.style.touchAction;
  view.style.touchAction = "none";

  view.addEventListener(
    "pointerdown",
    (event) => {
      endedInDrag = false;
      if (pointers.size === 0 && claimed.size === 0) {
        const taken = config.claim?.(detailOf(event));
        if (taken !== undefined) {
          claimed.set(event.pointerId, taken);
          view.setPointerCapture(event.pointerId);
          return;
        }
      }
      const press = {
        pointerType: event.pointerType,
        button: event.button,
        isOnControl: isOnControl(view, event.target),
      };
      const isSecond = pointers.size === 1;
      const hasRoom = pointers.size === 0 || (isSecond && (config.pinch ?? "none") !== "none");
      if (claimed.size > 0 || !hasRoom || !takesPress(press, config.press)) {
        return;
      }
      camera.hold();
      const at = { x: event.clientX, y: event.clientY };
      pointers.set(event.pointerId, at);
      if (isSecond) {
        return;
      }
      origin = at;
      isDragging = false;
      hasPinched = false;
      trail.clear();
      trail.add(event.timeStamp, at.x, at.y);
      if (config.press?.hold === "on-press") {
        view.setPointerCapture(event.pointerId);
        event.preventDefault();
      }
    },
    { signal }
  );

  view.addEventListener(
    "pointermove",
    (event) => {
      const tool = claimed.get(event.pointerId);
      if (tool !== undefined) {
        tool.move?.(event);
        return;
      }
      const before = pointers.get(event.pointerId);
      if (before === undefined || origin === undefined) {
        return;
      }
      const now = { x: event.clientX, y: event.clientY };
      pointers.set(event.pointerId, now);
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other !== undefined) {
        const moved = pinchStep([before, other], [now, other]);
        const step = pinchAs(
          { ...moved, anchor: pointOn(view, clientPoint(moved.anchor)) },
          config.pinch
        );
        hasPinched = true;
        isDragging = true;
        if (step !== undefined) {
          if (camera instanceof DepthCamera) {
            camera.pinch(step, size());
          } else {
            camera.pinch(step);
          }
        }
        return;
      }
      if (!isDragging) {
        if (!hasDragged(origin, now, config.press?.dragAfterPx)) {
          pointers.set(event.pointerId, before);
          return;
        }
        // The pointer is taken only once the press is a drag, so one that stays put is still a
        // click on whatever is under it.
        isDragging = true;
        view.setPointerCapture(event.pointerId);
        view.toggleAttribute("data-dragging", true);
      }
      camera.panBy(now.x - before.x, now.y - before.y);
      trail.add(event.timeStamp, now.x, now.y);
    },
    { signal }
  );

  const letGo = (event: PointerEvent): void => {
    const tool = claimed.get(event.pointerId);
    if (tool !== undefined) {
      claimed.delete(event.pointerId);
      if (event.type === "pointerup") {
        tool.end?.(event);
      } else {
        tool.cancel?.();
      }
      return;
    }
    if (!pointers.delete(event.pointerId)) {
      return;
    }
    const [left] = pointers.values();
    if (left !== undefined) {
      // One finger of a pinch is left: it carries on as a drag from where it is.
      trail.clear();
      trail.add(event.timeStamp, left.x, left.y);
      return;
    }
    view.toggleAttribute("data-dragging", false);
    const start = origin;
    origin = undefined;
    if (event.type !== "pointerup" || start === undefined) {
      return;
    }
    const end = { x: event.clientX, y: event.clientY };
    if (!hasPinched && isTap(start, end, config.press?.tapWithinPx)) {
      const tap: Tap = { at: end, time: event.timeStamp };
      const isDouble = isDoubleTap(tap, lastTap, config.press);
      lastTap = tapToHold(tap, isDouble);
      (isDouble ? config.onDoubleTap : config.onTap)?.call(config, detailOf(event));
      return;
    }
    if (isDragging) {
      endedInDrag = true;
      camera.release(trail.velocityAt(event.timeStamp));
    }
  };
  view.addEventListener("pointerup", letGo, { signal });
  view.addEventListener("pointercancel", letGo, { signal });

  // The click a browser sends when a drag is let go is not a click on what the drag ended over.
  view.addEventListener(
    "click",
    (event) => {
      if (endedInDrag && config.press?.clickAfterDrag === "swallow") {
        event.preventDefault();
        event.stopPropagation();
      }
      endedInDrag = false;
    },
    { capture: true, signal }
  );

  // A press the canvas has taken does not also start the browser's own drag of a link or a picture.
  view.addEventListener(
    "dragstart",
    (event) => {
      if (pointers.size > 0) {
        event.preventDefault();
      }
    },
    { signal }
  );

  view.addEventListener(
    "wheel",
    (event) => {
      if (camera.scroll(event, size(), pointOn(view, event))) {
        event.preventDefault();
      }
    },
    { passive: false, signal }
  );

  view.addEventListener(
    "keydown",
    (event) => {
      if (config.keys === undefined || isOnControl(view, event.target)) {
        return;
      }
      const intent = keyIntent(event, config.keys);
      if (intent.kind === "none" || (intent.kind === "whole" && config.onWhole === undefined)) {
        return;
      }
      event.preventDefault();
      if (intent.kind === "pan") {
        camera.hold();
        camera.panBy(intent.dx, intent.dy);
      } else if (intent.kind === "zoom") {
        camera.zoomBy(intent.steps, size());
      } else {
        config.onWhole?.();
      }
    },
    { signal }
  );

  // A drag given up stops where it is: no carrying on, and no tap.
  const giveUp = (): void => {
    if (pointers.size === 0 || (config.dragEnds ?? "on-release") === "on-release") {
      return;
    }
    for (const id of pointers.keys()) {
      if (view.hasPointerCapture(id)) {
        view.releasePointerCapture(id);
      }
    }
    pointers.clear();
    origin = undefined;
    endedInDrag = isDragging;
    view.toggleAttribute("data-dragging", false);
  };
  const page = view.ownerDocument.defaultView;
  page?.addEventListener("blur", giveUp, { signal });
  page?.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        giveUp();
      }
    },
    { signal }
  );

  return () => {
    stopping.abort();
    for (const tool of claimed.values()) {
      tool.cancel?.();
    }
    claimed.clear();
    pointers.clear();
    view.toggleAttribute("data-dragging", false);
    view.style.touchAction = touchActionBefore;
  };
}

function clientPoint(point: Point): { clientX: number; clientY: number } {
  return { clientX: point.x, clientY: point.y };
}
