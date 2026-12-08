/** A wheel turns once per notch: what comes within this many milliseconds is the same notch. */
export const WHEEL_REST = 430;

/** The least a wheel must move to count, so a resting trackpad turns nothing. */
export const WHEEL_LEAST = 4;

/**
 * Whether something under a wheel event, inside an element, still scrolls the way the wheel is
 * going: a page that scrolls inside itself, short of its end.
 */
export function scrollsFurther(event: WheelEvent, within: Element): boolean {
  for (const on of event.composedPath()) {
    if (on === within) {
      return false;
    }
    if (!(on instanceof Element) || on.scrollHeight <= on.clientHeight) {
      continue;
    }
    const overflow = getComputedStyle(on).overflowY;
    if (overflow !== "auto" && overflow !== "scroll") {
      continue;
    }
    const isShort =
      event.deltaY > 0 ? on.scrollTop + on.clientHeight < on.scrollHeight - 1 : on.scrollTop > 0;
    if (isShort) {
      return true;
    }
  }
  return false;
}
