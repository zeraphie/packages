/**
 * ─ The hinge ─
 *
 * A book of real leaves in CSS 3D. Each leaf is an element with a page
 * on its front and its back, so a turning leaf is the pages themselves
 * and nothing is copied. With two pages open a leaf hangs on the spine;
 * with one it hangs on the top edge, with a blank back to show as it
 * goes over. A leaf is one flat plane: it turns, and does not bend.
 */

import {
  isBehind,
  leafAngle,
  leafCount,
  leafPages,
  leafPose,
  type PerView,
  type Turn,
} from "./leaves.js";

/** A book built as hinged leaves. */
export interface Hinge {
  /** Lays every leaf where the book's state puts it; `shade` is how dark a turning leaf gets, 0 to 1. */
  pose(spread: number, turn: Turn | undefined, shade: number): void;
  /** Takes the leaves away and hands the pages back to the book, in order. */
  destroy(): void;
}

/**
 * Puts an element at the end of another. Where the browser can move it, it does, so what the
 * element holds keeps its state: focus, a running animation, a scroll.
 */
function place(into: Element, moved: Element): void {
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

/** Builds a book's leaves inside it, and moves its pages onto them. */
export function buildHinge(
  book: HTMLElement,
  pages: readonly HTMLElement[],
  perView: PerView
): Hinge {
  book.dataset["zptPages"] = String(perView);
  const leaves: HTMLElement[] = [];
  for (let at = 0; at < leafCount(pages.length, perView); at++) {
    const { front, back } = leafPages(at, pages.length, perView);
    const leaf = document.createElement("div");
    leaf.className = "zpt-leaf";
    book.append(leaf);
    for (const [side, page] of [
      ["front", front],
      ["back", back],
    ] as const) {
      const held = page === undefined ? undefined : pages[page];
      if (held !== undefined) {
        const face = document.createElement("div");
        face.className = "zpt-face";
        face.dataset["side"] = side;
        leaf.append(face);
        place(face, held);
      }
    }
    if (perView === 1 && front !== undefined) {
      const blank = document.createElement("div");
      blank.className = "zpt-face";
      blank.dataset["side"] = "back";
      leaf.append(blank);
    }
    leaves.push(leaf);
  }

  return {
    pose(spread, turn, shade) {
      leaves.forEach((leaf, at) => {
        const { turned, depth, isTurning } = leafPose(at, leaves.length, spread, turn);
        const angle = leafAngle(turned, perView);
        leaf.style.setProperty("--zpt-angle", `${angle.toFixed(2)}deg`);
        leaf.toggleAttribute("data-turned", turned === 1 && !isTurning);
        // Behind the book it lies under every leaf still to turn.
        leaf.style.setProperty("--zpt-depth", String(isBehind(turned, perView) ? 0 : depth));
        leaf.style.setProperty(
          "--zpt-shade",
          isTurning ? (Math.abs(Math.sin((Math.PI * angle) / 180)) * shade).toFixed(3) : "0"
        );
      });
    },
    destroy() {
      for (const page of pages) {
        place(book, page);
      }
      for (const leaf of leaves) {
        leaf.remove();
      }
      delete book.dataset["zptPages"];
    },
  };
}
