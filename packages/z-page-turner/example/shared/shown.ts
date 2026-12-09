/**
 * ─ What the demo says ─
 *
 * What the knob panel says of the book: the pages lying open, how it is
 * drawn, and a line for each event it sends. Pure, so the panel only puts
 * them on the page.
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

/**
 * An event the book sent, as a line of the panel's log, with what it carried: "zpt-turn-end 3-4 to
 * 5-6", or "zpt-layout 2 to a view".
 */
export function eventLine(
  type: string,
  detail: PageTurnerTurnDetail | PageTurnerLayoutDetail
): string {
  if ("from" in detail) {
    return `${type} ${asRead(detail.from, "-")} to ${asRead(detail.to, "-")}`;
  }
  return `${type} ${detail.pagesPerView} to a view`;
}
