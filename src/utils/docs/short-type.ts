/**
 * ─ A type, short ─
 *
 * A closed row of a type table shows its type in a few words, as
 * Fumadocs' rows do: as written while it is short, or else what kind of
 * type it is. The row opens on the type in full.
 */

import { topLevelParts } from "./unions.js";

/** The longest type a closed row shows as written, in characters. */
export const SHORT_TYPE_LENGTH = 28;

// A generic type and what it is given, such as `Partial<PageTurnerTurnAnimation>`.
const GENERIC = /^((?:readonly\s+)?[A-Za-z_$][\w$.]*)<.*>(\[\])?$/su;

/**
 * A type as a closed row shows it: as written up to the short length, or else `union`,
 * `function` or `object`, a generic's name with what it is given left out, or the start of it.
 */
export function shortTypeOf(type: string): string {
  const written = type.trim();
  if (written.length <= SHORT_TYPE_LENGTH) {
    return written;
  }
  if (topLevelParts(written).length > 1) {
    return "union";
  }
  if (written.startsWith("(") && written.includes("=>")) {
    return "function";
  }
  if (written.startsWith("{")) {
    return "object";
  }
  const [, name, list = ""] = GENERIC.exec(written) ?? [];
  if (name !== undefined) {
    return `${name}<…>${list}`;
  }
  return `${written.slice(0, SHORT_TYPE_LENGTH - 1)}…`;
}
