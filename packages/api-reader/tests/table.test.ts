import { describe, expect, test } from "bun:test";

import { ApiNameError, type ApiExport, type ApiField, type ApiModel } from "../src/model.js";
import { typeTable } from "../src/table.js";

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

function modelOf(...exports: ApiExport[]): ApiModel {
  return { entry: "src/index.ts", exports };
}

function typeOf(
  name: string,
  fields: ApiField[],
  kind: ApiExport["kind"] = "interface"
): ApiExport {
  return { name, kind, doc: "", tags: [], type: name, fields, members: [], signatures: [] };
}

describe("typeTable", () => {
  test("gives a row per field, with its default apart from its other tags", () => {
    const model = modelOf(
      typeOf("Options", [
        field("duration", {
          tags: [
            { name: "default", text: "760" },
            { name: "deprecated", text: "Use time." },
          ],
        }),
        field("wheel", { type: "boolean", isOptional: true }),
      ])
    );
    expect(typeTable(model, "Options")).toEqual([
      {
        key: "duration",
        type: "number",
        isOptional: false,
        default: "760",
        doc: "",
        tags: [{ name: "deprecated", text: "Use time." }],
      },
      { key: "wheel", type: "boolean", isOptional: true, default: undefined, doc: "", tags: [] },
    ]);
  });

  test("follows a group with its fields, each keyed by its path", () => {
    const model = modelOf(
      typeOf("Config", [
        field("turnAnimation", {
          type: "Partial<TurnAnimation>",
          fields: [field("shape", { fields: [field("arc")] }), field("duration")],
        }),
        field("wheel"),
      ])
    );
    expect(typeTable(model, "Config").map((row) => row.key)).toEqual([
      "turnAnimation",
      "turnAnimation.shape",
      "turnAnimation.shape.arc",
      "turnAnimation.duration",
      "wheel",
    ]);
  });

  test("reads an object type alias as well as an interface", () => {
    const model = modelOf(typeOf("Point", [field("x"), field("y")], "type"));
    expect(typeTable(model, "Point").map((row) => row.key)).toEqual(["x", "y"]);
  });

  test("refuses a name the entry point does not export, or one that is not a type", () => {
    const model = modelOf({ ...typeOf("Lamp", []), kind: "class" });
    expect(() => typeTable(model, "Options")).toThrow(ApiNameError);
    expect(() => typeTable(model, "Lamp")).toThrow(ApiNameError);
  });
});
