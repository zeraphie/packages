/**
 * ─ The events a name sends ─
 *
 * The events an exported class or function says it sends, from its
 * `@fires` tags: the event's name, then when it is sent and what it carries.
 */

import { exportNamed, type ApiModel } from "./model.js";

/** One event a name sends. */
export interface ApiEvent {
  readonly name: string;
  /** When it is sent and what it carries. */
  readonly doc: string;
}

/**
 * The events an exported name sends, in the order its `@fires` tags list them.
 *
 * @throws {ApiNameError} When the entry point exports no such name.
 */
export function eventsOf(model: ApiModel, name: string): ApiEvent[] {
  const { tags } = exportNamed(model, name, [
    "class",
    "function",
    "interface",
    "type",
    "variable",
    "enum",
  ]);
  return tags
    .filter((tag) => tag.name === "fires")
    .map((tag) => {
      const [, event = "", doc = ""] = /^\s*(\S+)\s*([\s\S]*)$/u.exec(tag.text) ?? [];
      return { name: event, doc: doc.trim() };
    });
}
