import { describe, expect, test } from "bun:test";

import type { ApiExport, ApiField, ApiMember, ApiModel } from "z-internal-api-reader";

import {
  blockOf,
  jsdocAsMarkdown,
  thrownOf,
  type ApiBlock,
} from "../../../src/utils/docs/blocks.js";
import { DocFileError, type BlockKind } from "../../../src/utils/docs/markers.js";

const FILE = "packages/lamp/docs/lamp.md";

// Renders Markdown as a paragraph holding it, and nothing as nothing, as the site's renderer does.
const render = async (markdown: string): Promise<string> =>
  markdown === "" ? "" : `<p>${markdown}</p>`;

function exported(name: string, extra: Partial<ApiExport>): ApiExport {
  return {
    name,
    kind: "type",
    doc: "",
    tags: [],
    type: name,
    fields: [],
    members: [],
    signatures: [],
    ...extra,
  };
}

function field(name: string, extra: Partial<ApiField> = {}): ApiField {
  return {
    name,
    type: "number",
    isOptional: false,
    isReadonly: true,
    doc: "",
    tags: [],
    fields: [],
    ...extra,
  };
}

function member(name: string, kind: ApiMember["kind"], extra: Partial<ApiMember> = {}): ApiMember {
  return {
    name,
    kind,
    isStatic: false,
    isPrivate: false,
    isReadonly: false,
    type: "",
    signatures: [],
    doc: "",
    tags: [],
    ...extra,
  };
}

const MODEL: ApiModel = {
  entry: "src/index.ts",
  exports: [
    exported("Beam", { type: '"wide" | "narrow"' }),
    exported("LampConfig", {
      kind: "interface",
      fields: [
        field("beam", {
          type: "Beam",
          isOptional: true,
          doc: "How the light falls.",
          tags: [
            { name: "default", text: '"wide"' },
            { name: "deprecated", text: "Use {@link spread}." },
          ],
        }),
        field("fade", { type: "Partial<Fade>", fields: [field("duration")] }),
      ],
    }),
    exported("Lamp", {
      kind: "class",
      doc: "A lamp.",
      tags: [
        { name: "fires", text: "lamp-on When it lights." },
        { name: "example", text: "new Lamp();" },
      ],
      members: [
        member("brightness", "property", { isStatic: true, isReadonly: true, type: "number" }),
        member("config", "property", { isPrivate: true, isReadonly: true, type: "LampConfig" }),
        member("constructor", "constructor", {
          signatures: [
            {
              text: "(config?: LampConfig): Lamp",
              params: [
                {
                  name: "config",
                  type: "LampConfig",
                  isOptional: true,
                  doc: "What it is made with.",
                },
              ],
              returns: "Lamp",
            },
          ],
        }),
        member("isLit", "getter", {
          type: "boolean",
          tags: [{ name: "throws", text: "{RangeError} With no target." }],
        }),
        member("on", "method", {
          signatures: [
            {
              text: "(beam: Beam | number): void",
              params: [
                { name: "beam", type: "Beam | number", isOptional: false, doc: "Its beam." },
              ],
              returns: "void",
            },
          ],
          tags: [{ name: "example", text: "lamp.on(1);" }],
        }),
      ],
    }),
    exported("lamp", {
      kind: "function",
      signatures: [{ text: "(): Lamp", params: [], returns: "Lamp" }],
      tags: [{ name: "throws", text: "Never." }],
    }),
    exported("LAMPS", { kind: "variable", type: "4" }),
  ],
};

function block(kind: BlockKind, name: string): Promise<ApiBlock> {
  return blockOf({ kind: "marker", block: kind, name, line: 7 }, MODEL, FILE, render);
}

describe("blockOf", () => {
  test("draws a type's table: each row anchored by type and path, unions written out", async () => {
    const table = await block("table", "LampConfig");
    expect(table.kind === "table" && table.rows).toEqual([
      {
        key: "beam",
        anchor: "LampConfig.beam",
        depth: 0,
        type: '"wide" | "narrow"',
        isOptional: true,
        default: '"wide"',
        html: "<p>How the light falls.</p>",
        tags: [{ name: "deprecated", html: "<p>Use `spread`.</p>" }],
      },
      {
        key: "fade",
        anchor: "LampConfig.fade",
        depth: 0,
        type: "Partial<Fade>",
        isOptional: false,
        default: undefined,
        html: "",
        tags: [],
      },
      {
        key: "fade.duration",
        anchor: "LampConfig.fade.duration",
        depth: 1,
        type: "number",
        isOptional: false,
        default: undefined,
        html: "",
        tags: [],
      },
    ]);
  });

  test("draws a class's members in their groups, a group with none left out", async () => {
    const members = await block("members", "Lamp");
    if (members.kind !== "members") {
      throw new Error("not a members block");
    }
    expect(
      members.groups.map((group) => [group.label, group.members.map((one) => one.signature)])
    ).toEqual([
      ["Static", ["static readonly brightness: number"]],
      ["Constructor", ["new Lamp(config?: LampConfig)"]],
      ["Getters", ["get isLit: boolean"]],
      ["Methods", ["on(beam: Beam | number): void"]],
      ["Properties", ["private readonly config: LampConfig"]],
    ]);
  });

  test("gives each member its anchor, private flag, written params, throws and examples", async () => {
    const members = await block("members", "Lamp");
    const all = members.kind === "members" ? members.groups.flatMap((group) => group.members) : [];
    const byName = new Map(all.map((one) => [one.name, one]));
    expect(byName.get("config")).toMatchObject({ anchor: "Lamp.config", isPrivate: true });
    expect(byName.get("on")).toMatchObject({
      params: [
        {
          name: "beam",
          type: '"wide" | "narrow" | number',
          isOptional: false,
          html: "<p>Its beam.</p>",
        },
      ],
      examples: ["lamp.on(1);"],
    });
    expect(byName.get("isLit")?.throws).toEqual([
      { type: "RangeError", html: "<p>With no target.</p>" },
    ]);
  });

  test("draws a class's events, each anchored by its name", async () => {
    expect(await block("events", "Lamp")).toEqual({
      kind: "events",
      name: "Lamp",
      events: [{ name: "lamp-on", anchor: "lamp-on", html: "<p>When it lights.</p>" }],
    });
  });

  test("writes how a function, an alias and a constant are written, and nothing for a class", async () => {
    const signatures = await Promise.all(
      ["lamp", "Beam", "LAMPS", "Lamp"].map(async (name) => {
        const drawn = await block("doc", name);
        return drawn.kind === "doc" ? drawn.signature : "not a doc block";
      })
    );
    expect(signatures).toEqual([
      "function lamp(): Lamp",
      'type Beam = "wide" | "narrow"',
      "const LAMPS: 4",
      undefined,
    ]);
  });

  test("keeps a doc block's examples and what it throws", async () => {
    expect(await block("doc", "Lamp")).toMatchObject({
      html: "<p>A lamp.</p>",
      examples: ["new Lamp();"],
    });
    expect(await block("doc", "lamp")).toMatchObject({
      throws: [{ type: undefined, html: "<p>Never.</p>" }],
    });
  });

  test("fails with the file and the marker's line for a name the package does not export", async () => {
    const failure = block("table", "Torch");
    await expect(failure).rejects.toBeInstanceOf(DocFileError);
    await expect(failure).rejects.toThrow(`${FILE}:7`);
  });

  test("fails for a name of the wrong kind", async () => {
    await expect(block("members", "LampConfig")).rejects.toBeInstanceOf(DocFileError);
  });
});

describe("jsdocAsMarkdown", () => {
  test("writes a link as its name in code, or as its label where it gives one", () => {
    expect(jsdocAsMarkdown("See {@link checkGroups}.")).toBe("See `checkGroups`.");
    expect(jsdocAsMarkdown("See {@link checkGroups the check}.")).toBe("See the check.");
    expect(jsdocAsMarkdown("See {@link checkGroups | the check}.")).toBe("See the check.");
    expect(jsdocAsMarkdown("No links {here}.")).toBe("No links {here}.");
  });
});

describe("thrownOf", () => {
  test("takes the error's type off the front of a throws tag", () => {
    expect(thrownOf("{RangeError} When wrong.")).toEqual({
      type: "RangeError",
      text: "When wrong.",
    });
    expect(thrownOf("When wrong.")).toEqual({ type: undefined, text: "When wrong." });
  });
});
