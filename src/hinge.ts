/**
 * ─ The hinge ─
 *
 * A book of real leaves in CSS 3D. Each leaf is an element hung on the
 * spine with a page on its front and its back, so a turning leaf is
 * the pages themselves and nothing is copied. A leaf is one flat
 * plane: it turns, and does not bend.
 */

import { leafCount, leafPages, leafPose, type Turn } from "./leaves.js";

/** A book built as hinged leaves. */
export interface Hinge {
  /** Lays every leaf where the book's state puts it; `shade` is how dark a turning leaf gets, 0 to 1. */
  pose(spread: number, turn: Turn | undefined, shade: number): void;
  /** Takes the leaves away and hands the pages back to the book, in order. */
  destroy(): void;
}

function face(side: "front" | "back", page: HTMLElement | undefined): HTMLElement | undefined {
  if (page === undefined) {
    return undefined;
  }
  const made = document.createElement("div");
  made.className = "zpt-face";
  made.dataset["side"] = side;
  made.append(page);
  return made;
}

/** Builds a book's leaves inside it, and moves its pages onto them. */
export function buildHinge(book: HTMLElement, pages: readonly HTMLElement[]): Hinge {
  const leaves: HTMLElement[] = [];
  for (let at = 0; at < leafCount(pages.length); at++) {
    const { front, back } = leafPages(at, pages.length);
    const leaf = document.createElement("div");
    leaf.className = "zpt-leaf";
    for (const made of [
      face("front", front === undefined ? undefined : pages[front]),
      face("back", back === undefined ? undefined : pages[back]),
    ]) {
      if (made !== undefined) {
        leaf.append(made);
      }
    }
    leaves.push(leaf);
  }
  book.append(...leaves);

  return {
    pose(spread, turn, shade) {
      leaves.forEach((leaf, at) => {
        const { turned, depth, isTurning } = leafPose(at, leaves.length, spread, turn);
        leaf.style.setProperty("--zpt-turned", turned.toFixed(4));
        leaf.style.setProperty("--zpt-depth", String(depth));
        leaf.style.setProperty(
          "--zpt-shade",
          isTurning ? (Math.sin(Math.PI * turned) * shade).toFixed(3) : "0"
        );
      });
    },
    destroy() {
      book.append(...pages);
      for (const leaf of leaves) {
        leaf.remove();
      }
    },
  };
}
