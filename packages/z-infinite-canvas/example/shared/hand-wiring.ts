/**
 * ─ Listening, by hand for now ─
 *
 * The package reads gestures but does not yet listen for them itself,
 * so the examples listen here: presses that become drags, two fingers
 * that pinch, a scroll, and the carrying on after a drag is let go.
 * Every decision is the package's; only the listeners are written
 * here. This file goes when the package listens for itself.
 */

import {
  coasted,
  coastFrom,
  hasDragged,
  pansWith,
  pinchStep,
  PointerTrail,
  type Coast,
  type CoastOptions,
  type PanButtons,
  type PinchStep,
  type Point,
} from "../../src/index.js";

/** What the listening is told as it goes, read afresh at each use so a knob takes hold at once. */
export interface HandWiring {
  panButtons(): PanButtons;
  dragAfterPx(): number;
  /** How to carry on after a drag, or undefined not to. */
  coast(): CoastOptions | undefined;
  /** A press has landed: whatever was moving the camera stops. */
  held(): void;
  /** Pan by a distance on screen. */
  drag(dx: number, dy: number): void;
  /** One step of a pinch, its anchor counted from the view's top left. */
  pinch(step: PinchStep): void;
  /** A scroll at a point of the view; says whether it was taken, so the page does not scroll too. */
  wheel(event: WheelEvent, at: Point): boolean;
}

/** Where an event is, counted from an element's top left. */
function pointOn(element: Element, at: { clientX: number; clientY: number }): Point {
  const box = element.getBoundingClientRect();
  return { x: at.clientX - box.left, y: at.clientY - box.top };
}

/**
 * Listens on a view until the signal ends.
 *
 * @param frame - What runs a callback at the next frame, for the carrying on.
 */
export function listenByHand(
  view: HTMLElement,
  wiring: HandWiring,
  frame: (callback: (time: number) => void) => unknown,
  signal: AbortSignal
): void {
  const pointers = new Map<number, Point>();
  const trail = new PointerTrail();
  let origin: Point | undefined;
  let isDragging = false;
  let coast: Coast | undefined;
  let coastAt = 0;

  const carryOn = (time: number): void => {
    if (coast === undefined || signal.aborted) {
      return;
    }
    const next = coasted(coast, Math.max(0, time - coastAt));
    coastAt = time;
    coast = next.coast;
    wiring.drag(next.by.x, next.by.y);
    if (coast !== undefined) {
      frame(carryOn);
    }
  };

  view.addEventListener(
    "pointerdown",
    (event) => {
      if (!pansWith(event.pointerType, event.button, wiring.panButtons())) {
        return;
      }
      coast = undefined;
      wiring.held();
      const at = { x: event.clientX, y: event.clientY };
      pointers.set(event.pointerId, at);
      if (pointers.size === 1) {
        origin = at;
        isDragging = false;
        trail.clear();
        trail.add(event.timeStamp, at.x, at.y);
      }
    },
    { signal }
  );

  view.addEventListener(
    "pointermove",
    (event) => {
      const before = pointers.get(event.pointerId);
      if (before === undefined || origin === undefined) {
        return;
      }
      const now = { x: event.clientX, y: event.clientY };
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other !== undefined) {
        const step = pinchStep([before, other], [now, other]);
        wiring.pinch({
          ...step,
          anchor: pointOn(view, { clientX: step.anchor.x, clientY: step.anchor.y }),
        });
        isDragging = true;
        pointers.set(event.pointerId, now);
        return;
      }
      if (!isDragging) {
        if (!hasDragged(origin, now, wiring.dragAfterPx())) {
          return;
        }
        // The pointer is taken only once the press is a drag, so one that stays put is still a
        // click on whatever is under it.
        isDragging = true;
        view.setPointerCapture(event.pointerId);
        view.toggleAttribute("data-dragging", true);
      }
      wiring.drag(now.x - before.x, now.y - before.y);
      trail.add(event.timeStamp, now.x, now.y);
      pointers.set(event.pointerId, now);
    },
    { signal }
  );

  const letGo = (event: PointerEvent): void => {
    if (!pointers.delete(event.pointerId)) {
      return;
    }
    view.toggleAttribute("data-dragging", false);
    const options = wiring.coast();
    if (pointers.size > 0 || !isDragging || event.type !== "pointerup" || options === undefined) {
      return;
    }
    coast = coastFrom(trail.velocityAt(event.timeStamp), options);
    if (coast !== undefined) {
      coastAt = performance.now();
      frame(carryOn);
    }
  };
  view.addEventListener("pointerup", letGo, { signal });
  view.addEventListener("pointercancel", letGo, { signal });

  // The click that ends a drag is not a click on what the drag ended over.
  view.addEventListener(
    "click",
    (event) => {
      if (isDragging) {
        isDragging = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { capture: true, signal }
  );
  view.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
  view.addEventListener(
    "wheel",
    (event) => {
      if (wiring.wheel(event, pointOn(view, event))) {
        coast = undefined;
        event.preventDefault();
      }
    },
    { passive: false, signal }
  );
}
