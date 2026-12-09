/**
 * ─ Scroll on back and forward ─
 *
 * The router restores a history entry's scroll as it swaps, but with the
 * page's own scroll behaviour, which may glide, and before custom elements
 * have drawn, which can cut it short. The entry's position is put back
 * again once their updates have run, at once and before the first paint.
 */

/** A scroll position, in pixels from the page's top left. */
export interface ScrollPosition {
  readonly left: number;
  readonly top: number;
}

/** The scroll position the router keeps in a history entry's state, if it holds one. */
export function storedScroll(state: unknown): ScrollPosition | undefined {
  if (typeof state !== "object" || state === null) {
    return undefined;
  }
  const { scrollX, scrollY } = state as { scrollX?: unknown; scrollY?: unknown };
  return typeof scrollX === "number" && typeof scrollY === "number"
    ? { left: scrollX, top: scrollY }
    : undefined;
}

/** Puts every swapped-in page at its history entry's scroll position at once. */
export function restoreScrollAtOnce(): void {
  document.addEventListener("astro:after-swap", () => {
    const at = storedScroll(history.state);
    if (at === undefined) {
      return;
    }
    // After the elements' pending updates, still before the first paint.
    queueMicrotask(() => {
      if (window.scrollX !== at.left || window.scrollY !== at.top) {
        window.scrollTo({ ...at, behavior: "instant" });
      }
    });
  });
}
