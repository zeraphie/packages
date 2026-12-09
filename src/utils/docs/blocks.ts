/**
 * ─ A marker's block ─
 *
 * What a marker in a docs page draws, as data a page shows: an export's
 * doc comment, an object type's table, a class's members or its events.
 * Every doc comment's words go through the Markdown renderer handed in, so
 * the blocks hold finished HTML; code from `@example` stays as text for
 * hp-code. A marker naming what the package does not export fails, with
 * the file and line.
 */

import {
  ApiNameError,
  classMembers,
  eventsOf,
  exportNamed,
  typeTable,
  type ApiMember,
  type ApiModel,
  type ApiParam,
  type ApiTag,
} from "z-internal-api-reader";

import { DocFileError, type DocMarker } from "./markers.js";
import { literalUnions, withUnionsWritten } from "./unions.js";

/** Renders Markdown to HTML. */
export type RenderMarkdown = (markdown: string) => Promise<string>;

/** A tag shown beside what it belongs to, its words rendered. */
export interface BlockTag {
  readonly name: string;
  readonly html: string;
}

/**
 * An export's doc comment, and the code of its examples. A function, an alias or a variable also
 * shows how it is written, and a function its parameters and what it throws.
 */
export interface DocTextBlock {
  readonly kind: "doc";
  readonly name: string;
  /** How it is written, such as `type PageTurnerShape = "arc" | "peel"`; none for a class or an interface. */
  readonly signature: string | undefined;
  readonly html: string;
  readonly params: readonly BlockParam[];
  readonly throws: readonly BlockThrow[];
  readonly examples: readonly string[];
}

/** One row of a type's table, with the anchor a link to it takes. */
export interface TableBlockRow {
  readonly key: string;
  readonly anchor: string;
  /** How many groups deep it sits: 0 for a field of the type itself. */
  readonly depth: number;
  readonly type: string;
  readonly isOptional: boolean;
  readonly default: string | undefined;
  readonly html: string;
  readonly tags: readonly BlockTag[];
}

/** An object type's table. */
export interface TableBlock {
  readonly kind: "table";
  readonly name: string;
  readonly rows: readonly TableBlockRow[];
}

/** What a member or function throws: the error's type where the tag names one, and when. */
export interface BlockThrow {
  readonly type: string | undefined;
  readonly html: string;
}

/** One parameter of a member, its words rendered. */
export interface BlockParam {
  readonly name: string;
  readonly type: string;
  readonly isOptional: boolean;
  readonly html: string;
}

/** One member of a class as a page shows it. */
export interface MemberEntry {
  readonly name: string;
  readonly anchor: string;
  readonly isPrivate: boolean;
  /** How it is written to be used, its modifiers first, such as `static canDrawPages(): boolean`. */
  readonly signature: string;
  readonly html: string;
  readonly params: readonly BlockParam[];
  readonly throws: readonly BlockThrow[];
  readonly examples: readonly string[];
}

/** One group of a class's members, under its label. */
export interface MemberGroup {
  readonly label: string;
  readonly members: readonly MemberEntry[];
}

/** A class's members, by group; a group with none is left out. */
export interface MembersBlock {
  readonly kind: "members";
  readonly name: string;
  readonly groups: readonly MemberGroup[];
}

/** One event a class sends, with the anchor a link to it takes. */
export interface EventEntry {
  readonly name: string;
  readonly anchor: string;
  readonly html: string;
}

/** The events a class sends. */
export interface EventsBlock {
  readonly kind: "events";
  readonly name: string;
  readonly events: readonly EventEntry[];
}

/** Any block a marker draws. */
export type ApiBlock = DocTextBlock | TableBlock | MembersBlock | EventsBlock;

// The groups a class's members show under, in order.
const MEMBER_GROUPS = [
  ["statics", "Static"],
  ["constructors", "Constructor"],
  ["getters", "Getters"],
  ["methods", "Methods"],
  ["properties", "Properties"],
] as const;

/**
 * The block a marker draws from a package's API.
 *
 * @param marker - The marker, with its line.
 * @param model - The package's API.
 * @param file - The docs file the marker is in, for the errors.
 * @param render - Renders a doc comment's Markdown.
 * @throws {DocFileError} When the package exports no such name, or it is the wrong kind.
 */
export async function blockOf(
  marker: DocMarker,
  model: ApiModel,
  file: string,
  render: RenderMarkdown
): Promise<ApiBlock> {
  try {
    return await drawn(marker, model, (text) => render(jsdocAsMarkdown(text)));
  } catch (error) {
    if (error instanceof ApiNameError) {
      throw new DocFileError(file, marker.line, error.message);
    }
    throw error;
  }
}

async function drawn(
  marker: DocMarker,
  model: ApiModel,
  render: RenderMarkdown
): Promise<ApiBlock> {
  const { name } = marker;
  const unions = literalUnions(model);
  const written = (type: string): string => withUnionsWritten(type, unions);
  switch (marker.block) {
    case "doc": {
      const exported = exportNamed(model, name, [
        "class",
        "function",
        "interface",
        "type",
        "variable",
        "enum",
      ]);
      const [signature] = exported.signatures;
      return {
        kind: "doc",
        name,
        signature: {
          function: `function ${name}${signature?.text ?? "()"}`,
          type: `type ${name} = ${written(exported.type)}`,
          variable: `const ${name}: ${exported.type}`,
          class: undefined,
          interface: undefined,
          enum: undefined,
        }[exported.kind],
        html: await render(exported.doc),
        params: await paramsOf(signature?.params ?? [], written, render),
        throws: await throwsOf(exported.tags, render),
        examples: textsOf(exported.tags, "example"),
      };
    }
    case "table": {
      const rows = await Promise.all(
        typeTable(model, name).map(async (row) => ({
          key: row.key,
          anchor: `${name}.${row.key}`,
          depth: row.key.split(".").length - 1,
          type: written(row.type),
          isOptional: row.isOptional,
          default: row.default,
          html: await render(row.doc),
          tags: await tagsOf(row.tags, render),
        }))
      );
      return { kind: "table", name, rows };
    }
    case "members": {
      const sorted = classMembers(model, name);
      const groups = await Promise.all(
        MEMBER_GROUPS.map(async ([key, label]) => ({
          label,
          members: await Promise.all(
            sorted[key].map((member) => memberEntryOf(name, member, written, render))
          ),
        }))
      );
      return { kind: "members", name, groups: groups.filter((group) => group.members.length > 0) };
    }
    case "events": {
      const events = await Promise.all(
        eventsOf(model, name).map(async (event) => ({
          name: event.name,
          anchor: event.name,
          html: await render(event.doc),
        }))
      );
      return { kind: "events", name, events };
    }
  }
}

async function memberEntryOf(
  className: string,
  member: ApiMember,
  written: (type: string) => string,
  render: RenderMarkdown
): Promise<MemberEntry> {
  const [signature] = member.signatures;
  const params = await paramsOf(signature?.params ?? [], written, render);
  return {
    name: member.name,
    anchor: `${className}.${member.name}`,
    isPrivate: member.isPrivate,
    signature: signatureOf(className, member),
    html: await render(member.doc),
    params,
    throws: await throwsOf(member.tags, render),
    examples: textsOf(member.tags, "example"),
  };
}

/**
 * How a member is written to be used, its modifiers first: `static canDrawPages(): boolean`,
 * `new PageTurner(config?: PageTurnerConfig)`, `get currentPage: readonly number[]`.
 */
export function signatureOf(className: string, member: ApiMember): string {
  const modifiers = [
    member.isPrivate ? "private " : "",
    member.isStatic ? "static " : "",
    member.isReadonly ? "readonly " : "",
  ].join("");
  const [signature] = member.signatures;
  switch (member.kind) {
    case "constructor": {
      const params = (signature?.params ?? []).map(
        (param) => `${param.name}${param.isOptional ? "?" : ""}: ${param.type}`
      );
      return `${modifiers}new ${className}(${params.join(", ")})`;
    }
    case "method":
      return `${modifiers}${member.name}${signature?.text ?? "()"}`;
    case "getter":
      return `${modifiers}get ${member.name}: ${member.type}`;
    case "setter":
      return `${modifiers}set ${member.name}: ${member.type}`;
    case "property":
      return `${modifiers}${member.name}: ${member.type}`;
  }
}

async function paramsOf(
  params: readonly ApiParam[],
  written: (type: string) => string,
  render: RenderMarkdown
): Promise<BlockParam[]> {
  return Promise.all(
    params.map(async (param) => ({
      name: param.name,
      type: written(param.type),
      isOptional: param.isOptional,
      html: await render(param.doc),
    }))
  );
}

/**
 * A doc comment's inline JSDoc as Markdown: `{@link name}` becomes the name as code, and
 * `{@link name label}` or `{@link name | label}` its label.
 */
export function jsdocAsMarkdown(text: string): string {
  return text.replace(
    /\{@link(?:code|plain)?\s+([^\s|}]+)(?:\s*\|\s*|\s+)?([^}]*)\}/gu,
    (_link, target: string, label: string) => (label.trim() === "" ? `\`${target}\`` : label.trim())
  );
}

/** A throws tag's text taken apart: the error's type, `{RangeError}`, where it opens on one. */
export function thrownOf(text: string): { type: string | undefined; text: string } {
  const [, type, rest = ""] = /^\s*\{([^}]+)\}\s*([\s\S]*)$/u.exec(text) ?? [];
  return type === undefined ? { type: undefined, text } : { type, text: rest };
}

async function throwsOf(tags: readonly ApiTag[], render: RenderMarkdown): Promise<BlockThrow[]> {
  return Promise.all(
    textsOf(tags, "throws").map(async (tag) => {
      const thrown = thrownOf(tag);
      return { type: thrown.type, html: await render(thrown.text) };
    })
  );
}

function textsOf(tags: readonly ApiTag[], name: string): string[] {
  return tags.filter((tag) => tag.name === name).map((tag) => tag.text);
}

async function tagsOf(tags: readonly ApiTag[], render: RenderMarkdown): Promise<BlockTag[]> {
  return Promise.all(tags.map(async (tag) => ({ name: tag.name, html: await render(tag.text) })));
}
