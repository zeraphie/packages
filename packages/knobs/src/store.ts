/**
 * ─ The kept values ─
 *
 * A package's knob values are kept in the browser's storage under one key, so
 * they carry from one of its example pages to the next. What comes back is
 * checked against the knobs as they are now: a value of the wrong kind, an
 * option gone, or a number out of range gives the knob's first value instead.
 */

import type { KnobValue, ValueKnob } from "./knob.js";
import { withinRange } from "./number.js";

/** The values a package's knobs hold, by each knob's key. */
export type KnobValues = Readonly<Record<string, KnobValue>>;

/** The part of the browser's storage the panel uses, so a test can hand in its own. */
export type KnobStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The storage key a package's values are kept under. */
export function storeKey(name: string): string {
  return `knobs:${name}`;
}

/** The values kept for a package; none when nothing is kept or what is kept cannot be read. */
export function readValues(storage: KnobStorage, name: string): KnobValues {
  let kept: unknown;
  try {
    kept = JSON.parse(storage.getItem(storeKey(name)) ?? "{}");
  } catch {
    return {};
  }
  if (typeof kept !== "object" || kept === null || Array.isArray(kept)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(kept).filter(
      (entry): entry is [string, KnobValue] =>
        typeof entry[1] === "string" ||
        typeof entry[1] === "number" ||
        typeof entry[1] === "boolean"
    )
  );
}

/** Keeps a package's values, or clears them when there are none to keep. */
export function writeValues(storage: KnobStorage, name: string, values: KnobValues): void {
  if (Object.keys(values).length === 0) {
    storage.removeItem(storeKey(name));
    return;
  }
  storage.setItem(storeKey(name), JSON.stringify(values));
}

/** The value a knob starts at: the one kept for it if it still fits the knob, or else its first. */
export function startingValue(knob: ValueKnob, kept: KnobValue | undefined): KnobValue {
  switch (knob.kind) {
    case "choice":
      return knob.options.some((option) => option.value === kept) ? (kept as string) : knob.value;
    case "number":
      return typeof kept === "number" && Number.isFinite(kept)
        ? withinRange(kept, knob)
        : knob.value;
    case "toggle":
      return typeof kept === "boolean" ? kept : knob.value;
  }
}

/**
 * The values worth keeping: those that differ from their knob's first value. A knob left at its
 * first value keeps nothing, so a later change to that first value still reaches it.
 */
export function valuesToKeep(knobs: readonly ValueKnob[], values: KnobValues): KnobValues {
  return Object.fromEntries(
    knobs
      .filter((knob) => knob.key in values && values[knob.key] !== knob.value)
      .map((knob) => [knob.key, values[knob.key] as KnobValue])
  );
}
