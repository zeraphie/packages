/**
 * ─ A type's table ─
 *
 * The rows a docs page shows for an object type: one per field, a group's
 * fields following it with their path, such as `turnAnimation.duration`.
 */

import { exportNamed, type ApiField, type ApiModel, type ApiTag } from "./model.js";

/** One row of a type's table. */
export interface TableRow {
  /** The field's path from the type, such as `turnAnimation.duration`. */
  readonly key: string;
  /** The type as the source writes it. */
  readonly type: string;
  readonly isOptional: boolean;
  /** What its `@default` tag says, as written; undefined with no such tag. */
  readonly default: string | undefined;
  readonly doc: string;
  /** Its other tags. */
  readonly tags: readonly ApiTag[];
}

/**
 * The table for an exported object type: a row per field, each group's own fields after it.
 *
 * @throws {ApiNameError} When the entry point exports no such name, or it is not a type.
 */
export function typeTable(model: ApiModel, name: string): TableRow[] {
  return rowsOf(exportNamed(model, name, ["interface", "type"]).fields, "");
}

function rowsOf(fields: readonly ApiField[], path: string): TableRow[] {
  return fields.flatMap((field) => {
    const key = `${path}${field.name}`;
    const row: TableRow = {
      key,
      type: field.type,
      isOptional: field.isOptional,
      default: field.tags.find((tag) => tag.name === "default")?.text,
      doc: field.doc,
      tags: field.tags.filter((tag) => tag.name !== "default"),
    };
    return [row, ...rowsOf(field.fields, `${key}.`)];
  });
}
