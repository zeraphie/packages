/**
 * ─ What a shut group says ─
 *
 * A group that is shut shows its values beside its name, so the panel reads
 * at a glance folded. The log keeps its newest lines first, and only a few.
 */

import { appliesNow } from "./applies.js";
import { holdsValue, type HeldValues, type KnobGroup } from "./knob.js";
import { numberText } from "./number.js";

/** How many heard events the log keeps. */
export const HEARD_KEPT = 5;

/**
 * What a group shows beside its name: nothing while it is open; shut, its own wording if it gives
 * one, or else its values in order, with a number's unit, a choice's option label and a toggle as
 * on or off, and how many lines its log holds. A knob with nothing to do now is left out.
 *
 * @param values The values its knobs hold, by key.
 * @param heard How many lines its log holds.
 */
export function summaryOf(
  group: KnobGroup,
  isOpen: boolean,
  values: HeldValues,
  heard: number
): string {
  if (isOpen) {
    return "";
  }
  if (group.summary !== undefined) {
    const held = Object.fromEntries(
      group.knobs.filter(holdsValue).map((knob) => [knob.key, values[knob.key] ?? knob.value])
    );
    return group.summary({ ...values, ...held });
  }
  return group.knobs
    .filter((knob) => appliesNow(knob, values))
    .flatMap((knob) => {
      switch (knob.kind) {
        case "choice": {
          const value = values[knob.key] ?? knob.value;
          return [knob.options.find((option) => option.value === value)?.label ?? String(value)];
        }
        case "number": {
          const text = numberText(Number(values[knob.key] ?? knob.value), knob.step);
          return [knob.unit === undefined ? text : `${text} ${knob.unit}`];
        }
        case "toggle":
          return [(values[knob.key] ?? knob.value) === true ? "on" : "off"];
        case "log":
          return [String(heard)];
        default:
          return [];
      }
    })
    .join(", ");
}

/** A log's lines with a new one heard: newest first, and no more than it keeps. */
export function heardWith(lines: readonly string[], line: string): string[] {
  return [line, ...lines].slice(0, HEARD_KEPT);
}
