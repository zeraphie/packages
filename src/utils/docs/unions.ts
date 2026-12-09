/**
 * ─ Small unions in place ─
 *
 * A type such as `PageTurnerShape` says less than what it stands for,
 * `"arc" | "peel"`. Where a docs page shows a type, an alias for a union
 * of literals is written out in its place, so the reader sees the values.
 */

import type { ApiModel } from "z-internal-api-reader";

// One literal: a quoted string, a number, or one of the literal keywords.
const LITERAL = /^(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|true|false|null|undefined)$/u;

/** The model's aliases for a union of literals, each by its name, with what it stands for. */
export function literalUnions(model: ApiModel): Map<string, string> {
  return new Map(
    model.exports
      .filter((exported) => exported.kind === "type")
      .filter((exported) => {
        const parts = topLevelParts(exported.type);
        return parts.length > 1 && parts.every((part) => LITERAL.test(part));
      })
      .map((exported) => [exported.name, topLevelParts(exported.type).join(" | ")])
  );
}

/**
 * A type with each of its union's members that names a literal union written out in its place:
 * `PageTurnerTurnTo | number` becomes `"next" | "previous" | "first" | "last" | number`. A name
 * inside brackets, such as `readonly PageTurnerShape[]`, stays as it is.
 */
export function withUnionsWritten(type: string, unions: ReadonlyMap<string, string>): string {
  const parts = topLevelParts(type);
  if (!parts.some((part) => unions.has(part))) {
    return type;
  }
  return parts.map((part) => unions.get(part) ?? part).join(" | ");
}

/** A type's members at its top level, split at each `|` outside brackets and quotes. */
export function topLevelParts(type: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let at = 0; at < type.length; at += 1) {
    const char = type[at] ?? "";
    if (quote !== undefined) {
      quote = char === quote ? undefined : quote;
    } else if (char === '"' || char === "'" || char === "`") {
      quote = char;
    } else if ("([{<".includes(char)) {
      depth += 1;
    } else if (")]}>".includes(char) && type[at - 1] !== "=") {
      depth -= 1;
    } else if (char === "|" && depth === 0) {
      parts.push(type.slice(start, at));
      start = at + 1;
    }
  }
  parts.push(type.slice(start));
  return parts.map((part) => part.trim()).filter((part) => part !== "");
}
