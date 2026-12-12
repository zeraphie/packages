/**
 * ─ Where a fit shows a box too big for the view ─
 *
 * A small picture for a knob's option: the box as an outline, and
 * inside it the part the view shows, filled, at its middle or in one of
 * its corners.
 */

import type { FitLocation } from "../../src/index.js";

// Where the filled part's top left sits in the picture, for each location.
const PLACES: Readonly<Record<FitLocation, readonly [number, number]>> = {
  centre: [8, 8.5],
  "top-left": [4.5, 6],
  "top-right": [11.5, 6],
  "bottom-left": [4.5, 11],
  "bottom-right": [11.5, 11],
};

/** A box with the part of it that shows filled in, as SVG markup, drawn in the colour of what holds it. */
export function fitLocationIcon(location: FitLocation): string {
  const [x, y] = PLACES[location];
  return [
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" aria-hidden="true">`,
    `<rect x="3" y="4.5" width="18" height="15"/>`,
    `<rect x="${x}" y="${y}" width="8" height="7" fill="currentColor" stroke="none"/>`,
    `</svg>`,
  ].join("");
}
