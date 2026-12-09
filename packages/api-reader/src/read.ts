/**
 * ─ Reading a package's API ─
 *
 * The one file that speaks to TypeScript's own API, which is a release
 * candidate in TypeScript 7: every call to it stays here, so a change to
 * it is a change to this file. It reads a package's source from its entry
 * point, as a program, and hands back the model.
 */

import { dirname, resolve } from "node:path";

import { SyntaxKind, type Node, type ParameterDeclaration } from "typescript/ast";
import {
  API,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  SignatureKind,
  SymbolFlags,
  TypeFlags,
  type Checker,
  type Signature,
  type Symbol as TsSymbol,
  type Type,
} from "typescript/sync";

import type {
  ApiExport,
  ApiExportKind,
  ApiField,
  ApiMember,
  ApiMemberKind,
  ApiModel,
  ApiParam,
  ApiSignature,
  ApiTag,
} from "./model.js";

// The parts of a declaration the reader looks at. TypeScript's own node types each hold some of
// them, so a declaration is read through this one view.
interface DeclarationView {
  readonly type?: Node;
  readonly modifiers?: readonly Node[];
}

// How deep fields are followed into the package's own object types, so a type that holds itself
// cannot loop.
const MOST_DEPTH = 4;

/**
 * Reads a package's API from its entry point: every name it exports, with its doc comment. An
 * object type written in the entry point's folder, or under it, is opened into its fields.
 *
 * @param entry - The entry point's path, such as `packages/z-page-turner/src/index.ts`.
 * @returns The model, in the order the entry point exports its names.
 */
export function readApi(entry: string): ApiModel {
  const path = resolve(entry).replaceAll("\\", "/");
  const api = new API({ cwd: dirname(path) });
  try {
    // The native side takes the enums' numbers; their names would not be understood.
    const program = api.createProgram([path], {
      module: ModuleKind.ESNext,
      moduleResolution: ModuleResolutionKind.Bundler,
      target: ScriptTarget.ESNext,
      strict: true,
    });
    const reader = new Reader(program.getProject().checker, dirname(path));
    return { entry, exports: reader.exportsOf(path) };
  } finally {
    api.close();
  }
}

class Reader {
  private readonly checker: Checker;
  // The entry point's folder, in the lower case TypeScript gives paths in: a type written under it
  // is the package's own.
  private readonly home: string;

  constructor(checker: Checker, home: string) {
    this.checker = checker;
    this.home = `${home.toLowerCase()}/`;
  }

  exportsOf(path: string): ApiExport[] {
    const module = this.checker.getSymbolOfSourceFile(path);
    if (module === undefined) {
      return [];
    }
    return this.checker.getExportsOfModule(module).map((exported) => {
      const target =
        exported.flags & SymbolFlags.Alias ? this.checker.getAliasedSymbol(exported) : exported;
      return this.exportOf(exported.name, target);
    });
  }

  private exportOf(name: string, symbol: TsSymbol): ApiExport {
    const kind = kindOf(symbol);
    const declared = this.checker.getDeclaredTypeOfSymbol(symbol);
    const valueType = this.checker.getTypeOfSymbol(symbol);
    return {
      name,
      kind,
      doc: this.docOf(symbol),
      tags: this.tagsOf(symbol),
      type: kind === "type" || kind === "variable" ? this.writtenType(symbol, valueType) : name,
      fields:
        kind === "interface" || (kind === "type" && this.isOwnObject(declared))
          ? this.fieldsOf(declared, 0)
          : [],
      members: kind === "class" ? this.membersOf(symbol, valueType) : [],
      signatures:
        kind === "function"
          ? this.checker
              .getSignaturesOfType(valueType, SignatureKind.Call)
              .map((signature) => this.signatureOf(signature))
          : [],
    };
  }

  private fieldsOf(type: Type, depth: number): ApiField[] {
    return this.checker.getPropertiesOfType(type).map((property) => {
      const value = this.checker.getNonNullableType(this.checker.getTypeOfSymbol(property));
      return {
        name: property.name,
        type: this.typeOf(property, value),
        isOptional: (property.flags & SymbolFlags.Optional) !== 0,
        isReadonly: hasModifier(property, SyntaxKind.ReadonlyKeyword),
        doc: this.docOf(property),
        tags: this.tagsOf(property),
        fields:
          depth < MOST_DEPTH && this.isOwnObject(value) ? this.fieldsOf(value, depth + 1) : [],
      };
    });
  }

  // An object type worth opening into fields: plain data, every field written in this package. An
  // array, a function or a DOM type is shown by its name instead.
  private isOwnObject(type: Type): boolean {
    if ((type.flags & TypeFlags.Object) === 0) {
      return false;
    }
    if (this.checker.getSignaturesOfType(type, SignatureKind.Call).length > 0) {
      return false;
    }
    const properties = this.checker.getPropertiesOfType(type);
    return (
      properties.length > 0 &&
      properties.every((property) =>
        property.declarations.every((declaration) => declaration.path.startsWith(this.home))
      )
    );
  }

  private membersOf(symbol: TsSymbol, classType: Type): ApiMember[] {
    const instance = [...symbol.getMembers().values()].map((member) =>
      member.name === "__constructor"
        ? this.constructorOf(member, classType)
        : this.memberOf(member, false)
    );
    const statics = [...symbol.getExports().values()]
      .filter((member) => member.name !== "prototype")
      .map((member) => this.memberOf(member, true));
    return [...statics, ...instance];
  }

  private constructorOf(symbol: TsSymbol, classType: Type): ApiMember {
    return {
      name: "constructor",
      kind: "constructor",
      isStatic: false,
      isPrivate: hasModifier(symbol, SyntaxKind.PrivateKeyword),
      isReadonly: false,
      type: "",
      signatures: this.checker
        .getSignaturesOfType(classType, SignatureKind.Construct)
        .map((signature) => this.signatureOf(signature)),
      doc: this.docOf(symbol),
      tags: this.tagsOf(symbol).filter((tag) => tag.name !== "param"),
    };
  }

  private memberOf(symbol: TsSymbol, isStatic: boolean): ApiMember {
    const value = this.checker.getTypeOfSymbol(symbol);
    const signatures = this.checker
      .getSignaturesOfType(value, SignatureKind.Call)
      .map((signature) => this.signatureOf(signature));
    return {
      name: symbol.name,
      kind: memberKindOf(symbol, signatures.length > 0),
      isStatic,
      isPrivate: symbol.name.startsWith("#") || hasModifier(symbol, SyntaxKind.PrivateKeyword),
      isReadonly: hasModifier(symbol, SyntaxKind.ReadonlyKeyword),
      type: this.typeOf(symbol, value),
      signatures,
      doc: this.docOf(symbol),
      tags: this.tagsOf(symbol).filter((tag) => tag.name !== "param"),
    };
  }

  private signatureOf(signature: Signature): ApiSignature {
    return {
      text: this.checker.signatureToString(signature),
      params: signature.getParameters().map((param) => this.paramOf(param)),
      returns: this.checker.typeToString(this.checker.getReturnTypeOfSignature(signature)),
    };
  }

  private paramOf(symbol: TsSymbol): ApiParam {
    const declaration = symbol.declarations[0]?.resolve() as ParameterDeclaration | undefined;
    return {
      name: symbol.name,
      type: this.writtenType(symbol, this.checker.getTypeOfSymbol(symbol)),
      isOptional: declaration !== undefined && this.checker.isOptionalParameter(declaration),
      // A `@param` tag's text starts at its dash.
      doc: this.docOf(symbol).replace(/^-\s*/u, ""),
    };
  }

  // A field's or member's type. A method's declaration writes only what it returns, so its whole
  // type is printed.
  private typeOf(symbol: TsSymbol, type: Type): string {
    return symbol.flags & SymbolFlags.Method
      ? this.checker.typeToString(type)
      : this.writtenType(symbol, type);
  }

  // The type as the source writes it, or as TypeScript prints it where the source writes none.
  private writtenType(symbol: TsSymbol, type: Type): string {
    const written = viewOf(symbol)?.type?.getText();
    return written ?? this.checker.typeToString(type);
  }

  private docOf(symbol: TsSymbol): string {
    return this.checker.getDocumentationCommentOfSymbol(symbol);
  }

  private tagsOf(symbol: TsSymbol): ApiTag[] {
    return this.checker
      .getJsDocTagsOfSymbol(symbol)
      .map((tag) => ({ name: tag.name, text: tag.text ?? "" }));
  }
}

function viewOf(symbol: TsSymbol): DeclarationView | undefined {
  return symbol.declarations[0]?.resolve() as DeclarationView | undefined;
}

function hasModifier(symbol: TsSymbol, kind: SyntaxKind): boolean {
  return viewOf(symbol)?.modifiers?.some((modifier) => modifier.kind === kind) === true;
}

function kindOf(symbol: TsSymbol): ApiExportKind {
  if (symbol.flags & SymbolFlags.Class) {
    return "class";
  }
  if (symbol.flags & SymbolFlags.Interface) {
    return "interface";
  }
  if (symbol.flags & SymbolFlags.Enum) {
    return "enum";
  }
  if (symbol.flags & SymbolFlags.Function) {
    return "function";
  }
  if (symbol.flags & SymbolFlags.TypeAlias) {
    return "type";
  }
  return "variable";
}

function memberKindOf(symbol: TsSymbol, isCallable: boolean): ApiMemberKind {
  if (symbol.flags & SymbolFlags.GetAccessor) {
    return "getter";
  }
  if (symbol.flags & SymbolFlags.SetAccessor) {
    return "setter";
  }
  return isCallable ? "method" : "property";
}
