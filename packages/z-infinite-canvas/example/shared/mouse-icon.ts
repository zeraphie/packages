/**
 * ─ A mouse, with some of its buttons lit ─
 *
 * A small picture of a mouse for a knob's option, so which buttons pan
 * is seen rather than read: each button that pans is filled, and the
 * wheel too when the middle button does.
 */

/** Which of a mouse's buttons are lit. */
export interface LitButtons {
  readonly left?: boolean;
  readonly middle?: boolean;
  readonly right?: boolean;
}

// The panel's own face colour, which an option's picture is drawn on; the fallback is that colour.
const FACE = "var(--face, #202325)";

/** A mouse as SVG markup, drawn in the colour of what holds it, the lit buttons filled. */
export function mouseIcon(lit: LitButtons): string {
  const fill = (isLit: boolean | undefined): string => (isLit === true ? "currentColor" : "none");
  const wheel =
    lit.middle === true
      ? `fill="currentColor" stroke="${FACE}"`
      : `fill="${FACE}" stroke="currentColor"`;
  return [
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" aria-hidden="true">`,
    `<path d="M12 3a6 6 0 0 0-6 6v1h6z" fill="${fill(lit.left)}"/>`,
    `<path d="M12 3a6 6 0 0 1 6 6v1h-6z" fill="${fill(lit.right)}"/>`,
    `<path d="M6 10v5a6 6 0 0 0 12 0v-5"/>`,
    `<rect x="10.5" y="4.75" width="3" height="4.5" rx="1.5" ${wheel}/>`,
    `</svg>`,
  ].join("");
}
