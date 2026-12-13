/**
 * ─ Views that are kept ─
 *
 * What a canvas does to keep its view sensible without being asked
 * each time: which point stays put when the view changes size, whether
 * the content has gone out of view, and a view remembered for each
 * thing shown, so coming back to one finds it as it was left. Nothing
 * here listens or stores beyond what it is handed.
 */

import { pan, type CameraState } from "./camera-math.js";
import type { ViewSize, WorldRect } from "./geometry.js";

/** The point of a view that stays where it is in the world when the view changes size. */
export type ResizeKeeps = "top-left" | "centre";

/**
 * The camera for a view that has changed size: the same as it was to keep the top left, or
 * moved by half the change to keep what was at the middle there.
 */
export function resized(
  camera: CameraState,
  from: ViewSize,
  to: ViewSize,
  keeps: ResizeKeeps = "top-left"
): CameraState {
  if (keeps === "top-left") {
    return camera;
  }
  const dx = (to.width - from.width) / 2;
  const dy = (to.height - from.height) / 2;
  return dx === 0 && dy === 0 ? camera : pan(camera, dx, dy);
}

/**
 * Whether none of the content is on show: its box and what the camera shows do not meet. A box
 * that only touches the edge of what shows is out of view.
 *
 * @param visible - The part of the world on show, as a camera's `visible` gives it.
 */
export function isOutOfView(visible: WorldRect, content: WorldRect): boolean {
  return (
    content.right <= visible.left ||
    content.left >= visible.right ||
    content.bottom <= visible.top ||
    content.top >= visible.bottom
  );
}

/** What views are kept in: a `Map` does, or anything else that gets and sets by key. */
export interface ViewStore<Key> {
  get(key: Key): CameraState | undefined;
  set(key: Key, state: CameraState): unknown;
}

/** A camera whose view can be kept and put back. */
interface Kept {
  readonly current: CameraState;
  set(state: CameraState): void;
}

/** A view remembered for each key shown, so each is found again as it was left. */
export class KeptViews<Key> {
  private shown: Key | undefined;

  /**
   * @param store - What the views are kept in; a `Map` of its own when left out, which lasts as long as this does.
   */
  constructor(
    private readonly camera: Kept,
    private readonly store: ViewStore<Key> = new Map<Key, CameraState>()
  ) {}

  /** The key on show, if one has been shown. */
  get current(): Key | undefined {
    return this.shown;
  }

  /**
   * Shows a key: keeps the view the camera has under the key that was on show, then puts the
   * camera at the view kept for this one.
   *
   * @param first - The view for a key not shown before; left out, the camera stays where it is.
   * @returns Whether a view was kept for the key.
   */
  show(key: Key, first?: () => CameraState): boolean {
    this.keep();
    this.shown = key;
    const kept = this.store.get(key);
    const next = kept ?? first?.();
    if (next !== undefined) {
      this.camera.set(next);
    }
    return kept !== undefined;
  }

  /** Keeps the view the camera has under the key on show, as leaving the page would want. */
  keep(): void {
    if (this.shown !== undefined) {
      this.store.set(this.shown, this.camera.current);
    }
  }
}
