/**
 * ─ Listening, by hand for now ─
 *
 * The package's cameras take presses, pinches and scrolls but do not
 * yet listen for them, so the examples listen here: presses that
 * become drags, two fingers that pinch, a scroll, and the speed a drag
 * is let go at. Every decision is the package's; only the listeners
 * are written here. This file goes when the package listens for itself.
 */

import {
  hasDragged,
  pansWith,
  pinchStep,
  PointerTrail,
  type PanButtons,
  type PinchStep,
  type Point,
} from "../../src/index.js";

/** What the listening is told as it goes, read afresh at each use so a knob takes hold at once. */
export interface HandWiring {
  panButtons(): PanButtons;
  dragAfterPx(): number;
  /** A press has landed: whatever was moving the camera stops. */
  held(): void;
  /** A drag was let go, moving at a speed in pixels a millisecond each way. */
  released(velocity: Point): void;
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

/** Listens on a view until the signal ends. */
export function listenByHand(view: HTMLElement, wiring: HandWiring, signal: AbortSignal): void {
  const pointers = new Map<number, Point>();
  const trail = new PointerTrail();
  let origin: Point | undefined;
  let isDragging = false;

  view.addEventListener(
    "pointerdown",
    (event) => {
      if (!pansWith(event.pointerType, event.button, wiring.panButtons())) {
        return;
      }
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
    if (pointers.size === 0 && isDragging && event.type === "pointerup") {
      wiring.released(trail.velocityAt(event.timeStamp));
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
        event.preventDefault();
      }
    },
    { passive: false, signal }
  );
}
