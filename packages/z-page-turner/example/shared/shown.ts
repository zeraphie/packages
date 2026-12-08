/**
 * ─ What the demo says ─
 *
 * The words under every example's bar: the pages lying open, how the
 * book is drawn, and the last event the book sent. Pure, so each
 * framework only puts them on the page.
 */

import type {
  PageTurnerLayoutDetail,
  PageTurnerTurnDetail,
  PageTurnerView,
} from "../../src/index.js";

/** Pages as a reader counts them, from 1, joined by `joint`. */
function asRead(pages: readonly number[], joint: string): string {
  return pages.map((page) => page + 1).join(joint);
}

/** The pages lying open, said as a reader counts them, from 1: "Pages 5 and 6 of 12". */
export function pagesShown(currentPage: readonly number[], totalPages: number): string {
  return `${currentPage.length === 2 ? "Pages" : "Page"} ${asRead(currentPage, " and ")} of ${totalPages}`;
}

/** How the book is drawn, said for a reader: bent as a mesh, or turned on a hinge. */
export function viewShown(view: PageTurnerView): string {
  return view === "mesh"
    ? "Drawn as a mesh: the leaf bends."
    : "Drawn on a hinge: this browser cannot bend a live page, and the shape is not used.";
}

/** The last event the book sent, said for a reader with what it carried. */
export function eventHeard(
  type: string,
  detail: PageTurnerTurnDetail | PageTurnerLayoutDetail
): string {
  if ("from" in detail) {
    return `Heard ${type}, from ${asRead(detail.from, "-")} to ${asRead(detail.to, "-")}.`;
  }
  return `Heard ${type}, ${detail.pagesPerView} to a view.`;
}
