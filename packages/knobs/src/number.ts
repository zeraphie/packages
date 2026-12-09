/**
 * ─ Numbers on a knob ─
 *
 * A number knob's field takes whatever is typed, so what it reads is brought
 * into the knob's range and onto its step, and shown with as many decimals as
 * the step has. The slider's fill is the share of the range the value covers.
 */

/** The range and step a number knob keeps its value to. */
export interface NumberRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** How many decimals a step has: 0.02 has two, 20 has none. */
export function decimalsOf(step: number): number {
  const [, decimals = ""] = String(step).split(".");
  return decimals.length;
}

/** A number brought into a range and onto its step, counted from the range's least. */
export function withinRange(value: number, range: NumberRange): number {
  const clamped = Math.min(range.max, Math.max(range.min, value));
  const stepped = range.min + Math.round((clamped - range.min) / range.step) * range.step;
  return Number(Math.min(range.max, stepped).toFixed(decimalsOf(range.step)));
}

/**
 * The number typed in a knob's field, in its range and on its step; null when it holds no number,
 * so the field goes back to the value it had.
 *
 * @param text What the field holds: a number, with a unit or a decimal comma if typed so.
 */
export function readNumber(text: string, range: NumberRange): number | null {
  const value = Number.parseFloat(text.trim().replace(",", "."));
  return Number.isFinite(value) ? withinRange(value, range) : null;
}

/** A number as a knob shows it, with as many decimals as its step: 0.2 on a step of 0.02 is "0.20". */
export function numberText(value: number, step: number): string {
  return value.toFixed(decimalsOf(step));
}

/** How much of a range a value covers, as a percentage from 0 to 100, for the slider's fill. */
export function fillOf(value: number, range: NumberRange): number {
  const share = (value - range.min) / (range.max - range.min);
  return Math.min(100, Math.max(0, share * 100));
}
