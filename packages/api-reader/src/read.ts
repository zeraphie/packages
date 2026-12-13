/**
 * ─ Reading a package's API ─
 *
 * The one file that speaks to TypeScript's own API, which is a release
 * candidate in TypeScript 7: every call to it stays here, so a change to
 * it is a change to this file. It reads a package's source from its entry
 * point, as a program, and hands back the model. It asks through the
 * API's async side, the one that runs under both Node and Bun on every
 * system, so each read is awaited.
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
} from "typescript/async";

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
export async function readApi(entry: string): Promise<ApiModel> {
  const path = resolve(entry).replaceAll("\\", "/");
  const api = new API({ cwd: dirname(path) });
  try {
    // The native side takes the enums' numbers; their names would not be understood.
    const program = await api.createProgram([path], {
      module: ModuleKind.ESNext,
      moduleResolution: ModuleResolutionKind.Bundler,
      target: ScriptTarget.ESNext,
      strict: true,
    });
    const reader = new Reader(program.getProject().checker, dirname(path));
    return { entry, exports: await reader.exportsOf(path) };
  } finally {
    await api.close();
  }
}

class Reader {
  private readonly checker: Checker;
  // The entry point's folder, in lower case: a type written under it is the package's own.
  // TypeScript gives a path in lower case where the file system ignores case and as written where
  // it does not, so both sides are lowered before they are compared.
  private readonly home: string;

  constructor(checker: Checker, home: string) {
    this.checker = checker;
    this.home = `${home.toLowerCase()}/`;
  }

  async exportsOf(path: string): Promise<ApiExport[]> {
    const module = await this.checker.getSymbolOfSourceFile(path);
    if (module === undefined) {
      return [];
    }
    const exported = await this.checker.getExportsOfModule(module);
    return Promise.all(
      exported.map(async (symbol) => {
        const target =
          symbol.flags & SymbolFlags.Alias ? await this.checker.getAliasedSymbol(symbol) : symbol;
        return this.exportOf(symbol.name, target);
      })
    );
  }

  private async exportOf(name: string, symbol: TsSymbol): Promise<ApiExport> {
    const kind = kindOf(symbol);
    const [declared, valueType] = await Promise.all([
      this.checker.getDeclaredTypeOfSymbol(symbol),
      this.checker.getTypeOfSymbol(symbol),
    ]);
    return {
      name,
      kind,
      doc: await this.docOf(symbol),
      tags: await this.tagsOf(symbol),
      type:
        kind === "type" || kind === "variable" ? await this.writtenType(symbol, valueType) : name,
      fields:
        kind === "interface" || (kind === "type" && (await this.isOwnObject(declared)))
          ? await this.fieldsOf(declared, 0)
          : [],
      members: kind === "class" ? await this.membersOf(symbol, valueType) : [],
      signatures: kind === "function" ? await this.signaturesOf(valueType, SignatureKind.Call) : [],
    };
  }

  private async fieldsOf(type: Type, depth: number): Promise<ApiField[]> {
    const properties = await this.checker.getPropertiesOfType(type);
    return Promise.all(
      properties.map(async (property) => {
        const value = await this.checker.getNonNullableType(
          await this.checker.getTypeOfSymbol(property)
        );
        return {
          name: property.name,
          type: await this.typeOf(property, value),
          isOptional: (property.flags & SymbolFlags.Optional) !== 0,
          isReadonly: await hasModifier(property, SyntaxKind.ReadonlyKeyword),
          doc: await this.docOf(property),
          tags: await this.tagsOf(property),
          fields:
            depth < MOST_DEPTH && (await this.isOwnObject(value))
              ? await this.fieldsOf(value, depth + 1)
              : [],
        };
      })
    );
  }

  // An object type worth opening into fields: plain data, every field written in this package. An
  // array, a function or a DOM type is shown by its name instead.
  private async isOwnObject(type: Type): Promise<boolean> {
    if ((type.flags & TypeFlags.Object) === 0) {
      return false;
    }
    if ((await this.checker.getSignaturesOfType(type, SignatureKind.Call)).length > 0) {
      return false;
    }
    const properties = await this.checker.getPropertiesOfType(type);
    return (
      properties.length > 0 &&
      properties.every((property) =>
        property.declarations.every((declaration) =>
          declaration.path.toLowerCase().startsWith(this.home)
        )
      )
    );
  }

  private async membersOf(symbol: TsSymbol, classType: Type): Promise<ApiMember[]> {
    const [members, exported] = await Promise.all([symbol.getMembers(), symbol.getExports()]);
    const instance = [...members.values()].map((member) =>
      member.name === "__constructor"
        ? this.constructorOf(member, classType)
        : this.memberOf(member, false)
    );
    const statics = [...exported.values()]
      .filter((member) => member.name !== "prototype")
      .map((member) => this.memberOf(member, true));
    return Promise.all([...statics, ...instance]);
  }

  private async constructorOf(symbol: TsSymbol, classType: Type): Promise<ApiMember> {
    return {
      name: "constructor",
      kind: "constructor",
      isStatic: false,
      isPrivate: await hasModifier(symbol, SyntaxKind.PrivateKeyword),
      isReadonly: false,
      type: "",
      signatures: await this.signaturesOf(classType, SignatureKind.Construct),
      doc: await this.docOf(symbol),
      tags: (await this.tagsOf(symbol)).filter((tag) => tag.name !== "param"),
    };
  }

  private async memberOf(symbol: TsSymbol, isStatic: boolean): Promise<ApiMember> {
    const value = await this.checker.getTypeOfSymbol(symbol);
    const signatures = await this.signaturesOf(value, SignatureKind.Call);
    return {
      name: symbol.name,
      kind: memberKindOf(symbol, signatures.length > 0),
      isStatic,
      isPrivate:
        symbol.name.startsWith("#") || (await hasModifier(symbol, SyntaxKind.PrivateKeyword)),
      isReadonly: await hasModifier(symbol, SyntaxKind.ReadonlyKeyword),
      type: await this.typeOf(symbol, value),
      signatures,
      doc: await this.docOf(symbol),
      tags: (await this.tagsOf(symbol)).filter((tag) => tag.name !== "param"),
    };
  }

  private async signaturesOf(type: Type, kind: SignatureKind): Promise<ApiSignature[]> {
    const signatures = await this.checker.getSignaturesOfType(type, kind);
    return Promise.all(signatures.map((signature) => this.signatureOf(signature)));
  }

  private async signatureOf(signature: Signature): Promise<ApiSignature> {
    const params = await signature.getParameters();
    return {
      text: await this.checker.signatureToString(signature),
      params: await Promise.all(params.map((param) => this.paramOf(param))),
      returns: await this.checker.typeToString(
        await this.checker.getReturnTypeOfSignature(signature)
      ),
    };
  }

  private async paramOf(symbol: TsSymbol): Promise<ApiParam> {
    const declaration = (await symbol.declarations[0]?.resolve()) as
      | ParameterDeclaration
      | undefined;
    return {
      name: symbol.name,
      type: await this.writtenType(symbol, await this.checker.getTypeOfSymbol(symbol)),
      isOptional:
        declaration !== undefined && (await this.checker.isOptionalParameter(declaration)),
      // A `@param` tag's text starts at its dash.
      doc: (await this.docOf(symbol)).replace(/^-\s*/u, ""),
    };
  }

  // A field's or member's type. A method's declaration writes only what it returns, so its whole
  // type is printed.
  private typeOf(symbol: TsSymbol, type: Type): Promise<string> {
    return symbol.flags & SymbolFlags.Method
      ? this.checker.typeToString(type)
      : this.writtenType(symbol, type);
  }

  // The type as the source writes it, or as TypeScript prints it where the source writes none.
  private async writtenType(symbol: TsSymbol, type: Type): Promise<string> {
    const written = (await viewOf(symbol))?.type?.getText();
    return written ?? this.checker.typeToString(type);
  }

  private docOf(symbol: TsSymbol): Promise<string> {
    return this.checker.getDocumentationCommentOfSymbol(symbol);
  }

  private async tagsOf(symbol: TsSymbol): Promise<ApiTag[]> {
    const tags = await this.checker.getJsDocTagsOfSymbol(symbol);
    return tags.map((tag) => ({ name: tag.name, text: tag.text ?? "" }));
  }
}

async function viewOf(symbol: TsSymbol): Promise<DeclarationView | undefined> {
  return (await symbol.declarations[0]?.resolve()) as DeclarationView | undefined;
}

async function hasModifier(symbol: TsSymbol, kind: SyntaxKind): Promise<boolean> {
  return (await viewOf(symbol))?.modifiers?.some((modifier) => modifier.kind === kind) === true;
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
