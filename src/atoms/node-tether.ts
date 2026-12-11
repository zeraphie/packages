/**
 * ─ A tether's element ─
 *
 * The element NodeTether.astro draws: a curve between two hexes with a
 * socket at each end. It is drawn once and then placed again and again,
 * so it follows its hexes as they move; it is never taken out of the
 * page, only off show, and draws itself in when it comes back.
 */

import type { Point } from "../utils/home/lattice.js";
import { type Tether, tetherPath } from "../utils/home/tether.js";

/** A tether between two hexes, as an element a page places on its curve. */
export class NodeTether extends HTMLElement {
  /**
   * Puts the tether on a curve, or takes it off show when there is none.
   *
   * @param origin - The world point the element itself stands at.
   * @param opacity - How strongly it shows, from 0 to 1.
   */
  place(curve: Tether | undefined, origin: Point, opacity = 1): void {
    this.toggleAttribute("data-on", curve !== undefined);
    if (curve === undefined) {
      return;
    }
    this.style.setProperty("--tether-opacity", String(opacity));
    this.querySelector("path")?.setAttribute("d", tetherPath(curve, origin));
    const sockets = this.querySelectorAll("circle");
    for (const [at, end] of [curve.start, curve.end].entries()) {
      sockets[at]?.setAttribute("cx", String(end.x - origin.x));
      sockets[at]?.setAttribute("cy", String(end.y - origin.y));
    }
  }
}

// The module is taken by every script that places a tether, and the element is named once.
if (customElements.get("node-tether") === undefined) {
  customElements.define("node-tether", NodeTether);
}
