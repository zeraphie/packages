/**
 * ─ The hinge ─
 *
 * A book of real leaves in CSS 3D. Each leaf is an element with a page
 * on its front and its back, so a turning leaf is the pages themselves
 * and nothing is copied. With two pages open a leaf hangs on the spine;
 * with one it hangs on the top edge, with a blank back to show as it
 * goes over. A book of an odd number of pages ends on a blank page. A
 * leaf is one flat plane: it turns, and does not bend.
 */

import { place } from "./dom.js";
import {
  endsOnBlank,
  isBehind,
  leafAngle,
  leafCount,
  leafPages,
  leafPose,
  type PageTurnerPagesPerView,
} from "./leaves.js";
import type { BookView } from "./view.js";

/** A face with no page on it: blank paper. */
function blankFace(side: "front" | "back"): HTMLElement {
  const face = document.createElement("div");
  face.className = "zpt-face";
  face.dataset["side"] = side;
  face.toggleAttribute("data-blank", true);
  return face;
}

/** Builds a book's leaves inside it, and moves its pages onto them. */
export function buildHinge(
  book: HTMLElement,
  pages: readonly HTMLElement[],
  perView: PageTurnerPagesPerView
): BookView {
  book.dataset["zptPages"] = String(perView);
  book.dataset["zptView"] = "hinge";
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
      leaf.append(blankFace("back"));
    }
    leaves.push(leaf);
  }
  // A book of an odd number of pages ends on a blank one: the front of its last leaf.
  if (endsOnBlank(pages.length, perView)) {
    leaves.at(-1)?.append(blankFace("front"));
  }

  return {
    kind: "hinge",
    pose({ spread, turn, options }) {
      leaves.forEach((leaf, at) => {
        const { turned, depth, isTurning } = leafPose(at, leaves.length, spread, turn, perView);
        const angle = leafAngle(turned, perView);
        leaf.style.setProperty("--zpt-angle", `${angle.toFixed(2)}deg`);
        leaf.toggleAttribute("data-turned", turned === 1 && !isTurning);
        // Behind the book it lies under every leaf still to turn.
        leaf.style.setProperty("--zpt-depth", String(isBehind(turned, perView) ? 0 : depth));
        leaf.style.setProperty(
          "--zpt-shade",
          isTurning
            ? (Math.abs(Math.sin((Math.PI * angle) / 180)) * options.turnAnimation.shade).toFixed(3)
            : "0"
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
      delete book.dataset["zptView"];
    },
  };
}
