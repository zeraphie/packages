/**
 * ─ JSON as rows that fold ─
 *
 * The Code tab shows the reader's output as a tree: a row for each line of
 * the JSON, where an object or a list folds to one row that says how much
 * it holds and how it starts. Pure, so the tests read it; `tree-view.ts`
 * draws the rows.
 */

/** What a row's value is, which picks its colour. */
export type TreeValueKind = "string" | "number" | "boolean" | "null" | "bracket";

/** One row of the tree: a line of the JSON, or a folded object or list on one line. */
export interface TreeRow {
  /** Where the row's value sits: the keys that lead to it, as `pathOf` joins them. */
  readonly path: string;
  /** How far in the row sits; the outermost keys are at 0. */
  readonly depth: number;
  /** The row's key as the JSON writes it, quotes and all; empty for a list's item and a closing bracket. */
  readonly key: string;
  /** The value as the JSON writes it: a string, number or literal, or a bracket or a pair of them. */
  readonly value: string;
  readonly kind: TreeValueKind;
  /** Whether the row folds, and which way it lies now; null for a row that does not fold. */
  readonly isOpen: boolean | null;
  /** How a folded row starts: its first few entries, then its closing bracket. Empty on any other row. */
  readonly preview: string;
  /** How much a folded row holds, such as `6 items`. Empty on any other row. */
  readonly count: string;
  /** Whether a comma follows the row. */
  readonly hasComma: boolean;
  /** What a screen reader calls the row's value, for its fold button: its key, or `item 2`. */
  readonly name: string;
}

/** How many of a folded row's entries its preview shows. */
export const PREVIEW_ENTRIES = 3;

/** How much of a string a preview shows before it is cut. */
export const PREVIEW_TEXT = 15;

/** The path of a value from the keys that lead to it, outermost first. */
export function pathOf(keys: readonly string[]): string {
  return keys.map((key) => encodeURIComponent(key)).join("/");
}

function isBranch(value: unknown): value is Readonly<Record<string, unknown>> | readonly unknown[] {
  return typeof value === "object" && value !== null;
}

function kindOf(value: unknown): TreeValueKind {
  if (value === null) {
    return "null";
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return typeof value as "string" | "number" | "boolean";
  }
  return "bracket";
}

/**
 * The entries of an object or a list as JSON writes them: an object's entry that holds nothing is
 * left out, as `JSON.stringify` leaves it out.
 */
function entriesOf(value: object): [string, unknown][] {
  const entries = Object.entries(value);
  return Array.isArray(value) ? entries : entries.filter(([, held]) => held !== undefined);
}

function bracketsOf(value: object): readonly [string, string] {
  return Array.isArray(value) ? ["[", "]"] : ["{", "}"];
}

/** How much an object or a list holds, in words: `1 item`, `6 items`, `1 key`, `8 keys`. */
export function countOf(value: object): string {
  const count = entriesOf(value).length;
  const unit = Array.isArray(value) ? "item" : "key";
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

/** A value that is no object or list as JSON writes it; what JSON cannot write in a list is null there. */
function written(value: unknown): string {
  return JSON.stringify(value) ?? "null";
}

function glimpseOf(value: unknown): string {
  if (isBranch(value)) {
    const [open, close] = bracketsOf(value);
    return entriesOf(value).length === 0 ? `${open}${close}` : `${open}…${close}`;
  }
  if (typeof value === "string" && value.length > PREVIEW_TEXT) {
    return JSON.stringify(`${value.slice(0, PREVIEW_TEXT)}…`);
  }
  return written(value);
}

/** How an object or a list starts: its first few entries, each value cut short, and `…` when there are more. */
export function previewOf(value: object): string {
  const entries = entriesOf(value);
  const shown = entries
    .slice(0, PREVIEW_ENTRIES)
    .map(([key, held]) =>
      Array.isArray(value) ? glimpseOf(held) : `${JSON.stringify(key)}: ${glimpseOf(held)}`
    );
  if (entries.length > PREVIEW_ENTRIES) {
    shown.push("…");
  }
  return shown.join(", ");
}

/** The path of every object and list in a value that holds something, outermost first: all that can fold. */
export function branchPaths(value: unknown, keys: readonly string[] = []): string[] {
  if (!isBranch(value) || entriesOf(value).length === 0) {
    return [];
  }
  const inner = entriesOf(value).flatMap(([key, held]) => branchPaths(held, [...keys, key]));
  return keys.length === 0 ? inner : [pathOf(keys), ...inner];
}

/**
 * The rows of an object's entries, as they stand with some of its objects and lists open: an open
 * one takes a row for its opening bracket, its entries' rows, and a row for its closing bracket;
 * a shut one takes one row.
 *
 * @param value The object whose entries are shown; its own brackets are left out.
 * @param open The paths of the objects and lists that are open.
 */
export function treeRows(
  value: Readonly<Record<string, unknown>>,
  open: ReadonlySet<string>
): TreeRow[] {
  const rows: TreeRow[] = [];
  const walk = (holder: object, keys: readonly string[]): void => {
    const entries = entriesOf(holder);
    entries.forEach(([key, held], at) => {
      const path = pathOf([...keys, key]);
      const row = {
        path,
        depth: keys.length,
        key: Array.isArray(holder) ? "" : JSON.stringify(key),
        kind: kindOf(held),
        isOpen: null,
        preview: "",
        count: "",
        hasComma: at < entries.length - 1,
        name: Array.isArray(holder) ? `item ${key}` : key,
      } satisfies Partial<TreeRow>;
      if (!isBranch(held)) {
        rows.push({ ...row, value: written(held) });
        return;
      }
      const [opening, closing] = bracketsOf(held);
      if (entriesOf(held).length === 0) {
        rows.push({ ...row, value: `${opening}${closing}` });
        return;
      }
      if (!open.has(path)) {
        rows.push({
          ...row,
          value: opening,
          isOpen: false,
          preview: `${previewOf(held)} ${closing}`,
          count: countOf(held),
        });
        return;
      }
      rows.push({ ...row, value: opening, isOpen: true, hasComma: false });
      walk(held, [...keys, key]);
      rows.push({ ...row, key: "", value: closing });
    });
  };
  walk(value, []);
  return rows;
}
