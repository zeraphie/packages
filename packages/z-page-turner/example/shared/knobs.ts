/**
 * ─ The demo's controls ─
 *
 * What the bar above every example's book holds, written once so the
 * plain, Lit and React examples offer the same buttons, the same shapes
 * and the same sliders, each slider starting at the page turner's own
 * default.
 */

import { PageTurner, type PageTurnerShape, type PageTurnerTurnTo } from "../../src/index.js";

/** A button of the bar: its words, and where it turns the book. */
export interface TurnButton {
  readonly label: string;
  readonly to: PageTurnerTurnTo;
}

/** The bar's buttons, in the order they sit. */
export const TURNS: readonly TurnButton[] = [
  { label: "First", to: "first" },
  { label: "Back", to: "previous" },
  { label: "Forward", to: "next" },
  { label: "Last", to: "last" },
];

/** The shapes a bent leaf can take, as the bar's picker offers them. */
export const SHAPES: readonly { readonly label: string; readonly value: PageTurnerShape }[] = [
  { label: "Arc", value: "arc" },
  { label: "Peel", value: "peel" },
];

/** A slider of the bar: its words, the turn setting it moves, and its range. */
export interface TurnSlider {
  readonly label: string;
  readonly key: "duration" | "fanGap";
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
}

/** The bar's sliders: a whole turn in milliseconds, and the gap between fanned leaves. */
export const SLIDERS: readonly TurnSlider[] = [
  {
    label: "Time",
    key: "duration",
    min: 200,
    max: 4000,
    step: 20,
    value: PageTurner.defaults.turnAnimation.duration,
  },
  {
    label: "Fan",
    key: "fanGap",
    min: 0,
    max: 0.6,
    step: 0.02,
    value: PageTurner.defaults.turnAnimation.fanGap,
  },
];

/**
 * Whether the address asks for the book alone ("?bare"), marking the page's body so its own heading
 * and words step aside; the example marks its own bar and room.
 */
export function markBare(): boolean {
  const isBare = new URLSearchParams(location.search).has("bare");
  document.body.toggleAttribute("data-bare", isBare);
  return isBare;
}
