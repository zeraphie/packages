/**
 * Puts an element at the end of another. Where the browser can move it, it does, so what the
 * element holds keeps its state: focus, a running animation, a scroll.
 */
export function place(into: Element, moved: Element): void {
  if ("moveBefore" in into && moved.isConnected && into.isConnected) {
    try {
      // A new parent the browser has not styled yet restarts animations moved into it.
      void getComputedStyle(into).display;
      into.moveBefore(moved, null);
      return;
    } catch {
      // Not movable from where it is; it is put there afresh.
    }
  }
  into.append(moved);
}
