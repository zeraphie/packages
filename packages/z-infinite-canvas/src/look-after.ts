/**
 * ─ A view that looks after itself ─
 *
 * Watches the element a canvas shows in, and keeps its camera sensible
 * as the element changes size: it opens on a view of the caller's
 * choosing until the camera is first moved, keeps a chosen point put
 * after that, and says when the content has gone out of view, so the
 * page can offer a way back. Nothing happens that is not asked for.
 */

import { Camera } from "./camera.js";
import type { CameraState } from "./camera-math.js";
import type { DepthCamera } from "./depth-camera.js";
import type { ViewSize, WorldRect } from "./geometry.js";
import { isOutOfView, resized, type ResizeKeeps } from "./views.js";

/**
 * What a view is looked after by, read afresh at each use. Everything left out takes the value
 * that does least. A depth camera is only placed again when its view changes size; the rest is
 * for a flat camera.
 */
export interface LookAfterConfig {
  /**
   * The view to open on, for a view of a size: the camera is put there, and put there again each
   * time the view changes size, until it is first moved by anything else. Left out, or returning
   * nothing, the camera is left where it is.
   */
  opening?(view: ViewSize): CameraState | undefined;
  /**
   * The point that stays put when the view changes size, once the camera has been moved.
   *
   * @default "top-left"
   */
  readonly resizeKeeps?: ResizeKeeps;
  /** The box that holds the content, for telling when it is out of view; left out, nothing is told. */
  content?(): WorldRect | undefined;
  /**
   * How long the content must be out of view before it is said to be lost, in milliseconds.
   *
   * @default 500
   */
  readonly lostAfterMs?: number;
  /** Told when the content has been out of view that long, and again when some of it is back. */
  onLost?(isLost: boolean): void;
}

/**
 * Looks after a camera's view in an element until stopped.
 *
 * @param view - The element the canvas shows in.
 * @returns What stops it: the watching and any wait gone.
 */
export function lookAfter(
  view: HTMLElement,
  camera: Camera | DepthCamera,
  config: LookAfterConfig = {}
): () => void {
  if (!(camera instanceof Camera)) {
    // A layer is placed from the view's middle, so a view of a new size places each again.
    const placing = new ResizeObserver(() => camera.set(camera.current));
    placing.observe(view);
    return () => placing.disconnect();
  }

  const measured = (): ViewSize => ({ width: view.clientWidth, height: view.clientHeight });
  let size: ViewSize | undefined;
  let opened: CameraState | undefined;
  let isTouched = false;
  let isLost = false;
  let wait: ReturnType<typeof setTimeout> | undefined;

  const stopWaiting = (): void => {
    clearTimeout(wait);
    wait = undefined;
  };
  const tell = (lost: boolean): void => {
    if (lost !== isLost) {
      isLost = lost;
      config.onLost?.(lost);
    }
  };

  const stopHearing = camera.onChange((state) => {
    isTouched ||= state !== opened;
    const content = config.content?.();
    if (content === undefined || config.onLost === undefined) {
      return;
    }
    if (!isOutOfView(camera.visible(measured()), content)) {
      stopWaiting();
      tell(false);
      return;
    }
    wait ??= setTimeout(() => {
      wait = undefined;
      tell(true);
    }, config.lostAfterMs ?? 500);
  });

  const sized = (): void => {
    const now = measured();
    // An element not yet laid out has no size to open on or to keep a point of.
    if (now.width === 0 || now.height === 0) {
      return;
    }
    const before = size;
    size = now;
    const opening = isTouched ? undefined : config.opening?.(size);
    if (opening !== undefined) {
      opened = opening;
      camera.set(opening);
      return;
    }
    if (before !== undefined) {
      camera.set(resized(camera.current, before, size, config.resizeKeeps));
    }
  };
  // Once now, so the view opens before its first frame, and then at each change of size.
  sized();
  const resizing = new ResizeObserver(sized);
  resizing.observe(view);

  return () => {
    resizing.disconnect();
    stopHearing();
    stopWaiting();
  };
}
