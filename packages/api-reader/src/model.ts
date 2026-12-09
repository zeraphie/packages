/**
 * ─ The model ─
 *
 * A package's API as the reader hands it over: each name its entry point
 * exports, with its doc comment, its tags, and what it holds. Nothing here
 * knows TypeScript's own API, so a page and a test both work from plain data.
 */

/** One tag of a doc comment: its name without the at sign, and its text. */
export interface ApiTag {
  readonly name: string;
  readonly text: string;
}

/** What kind of thing an exported name is. */
export type ApiExportKind = "interface" | "type" | "class" | "function" | "variable" | "enum";

/** One field of an object type, with the fields of its own object type when that is the package's. */
export interface ApiField {
  readonly name: string;
  /** The type as the source writes it. */
  readonly type: string;
  readonly isOptional: boolean;
  readonly isReadonly: boolean;
  readonly doc: string;
  readonly tags: readonly ApiTag[];
  readonly fields: readonly ApiField[];
}

/** One parameter of a signature. */
export interface ApiParam {
  readonly name: string;
  /** The type as the source writes it. */
  readonly type: string;
  readonly isOptional: boolean;
  /** What its `@param` tag says of it. */
  readonly doc: string;
}

/** One way a function, method or constructor is called. */
export interface ApiSignature {
  /** The whole signature, as TypeScript prints it. */
  readonly text: string;
  readonly params: readonly ApiParam[];
  readonly returns: string;
}

/** What kind of member of a class a member is; a field holding a function counts as a method. */
export type ApiMemberKind = "constructor" | "method" | "property" | "getter" | "setter";

/** One member of a class, private ones included. */
export interface ApiMember {
  readonly name: string;
  readonly kind: ApiMemberKind;
  readonly isStatic: boolean;
  readonly isPrivate: boolean;
  readonly isReadonly: boolean;
  /** The type as the source writes it: a property's or a getter's value, a method's whole type. */
  readonly type: string;
  readonly signatures: readonly ApiSignature[];
  readonly doc: string;
  /** Its tags, apart from `@param`, which its signatures' parameters carry. */
  readonly tags: readonly ApiTag[];
}

/** One name a package's entry point exports. */
export interface ApiExport {
  readonly name: string;
  readonly kind: ApiExportKind;
  readonly doc: string;
  readonly tags: readonly ApiTag[];
  /** The type as the source writes it: what an alias stands for, a variable's type, else its name. */
  readonly type: string;
  /** An object type's fields; none for anything else. */
  readonly fields: readonly ApiField[];
  /** A class's members; none for anything else. */
  readonly members: readonly ApiMember[];
  /** A function's signatures; none for anything else. */
  readonly signatures: readonly ApiSignature[];
}

/** A package's API: every name its entry point exports. */
export interface ApiModel {
  /** The entry point it was read from. */
  readonly entry: string;
  readonly exports: readonly ApiExport[];
}

/** Thrown when a page asks the model for a name it does not export, or for the wrong kind of name. */
export class ApiNameError extends Error {
  override readonly name = "ApiNameError";
}

/**
 * The export of that name, checked to be one of the kinds asked for.
 *
 * @throws {ApiNameError} When the entry point exports no such name, or it is another kind.
 */
export function exportNamed(
  model: ApiModel,
  name: string,
  kinds: readonly ApiExportKind[]
): ApiExport {
  const found = model.exports.find((exported) => exported.name === name);
  if (found === undefined) {
    throw new ApiNameError(
      `${model.entry} exports no "${name}". It exports: ${model.exports.map((exported) => exported.name).join(", ")}.`
    );
  }
  if (!kinds.includes(found.kind)) {
    throw new ApiNameError(
      `"${name}" in ${model.entry} is a ${found.kind}, where a ${kinds.join(" or ")} was asked for.`
    );
  }
  return found;
}
