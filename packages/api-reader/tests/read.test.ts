import { beforeAll, describe, expect, test } from "bun:test";
import { join } from "node:path";

import type { ApiExport, ApiMember, ApiModel } from "../src/model.js";
import { readApi } from "../src/read.js";

let model: ApiModel;

beforeAll(async () => {
  model = await readApi(join(import.meta.dir, "fixtures", "lamp.ts"));
});

function exported(name: string): ApiExport {
  const found = model.exports.find((candidate) => candidate.name === name);
  if (found === undefined) {
    throw new Error(`the fixture exports no ${name}`);
  }
  return found;
}

function member(name: string): ApiMember | undefined {
  return exported("Lamp").members.find((candidate) => candidate.name === name);
}

describe("readApi", () => {
  test("reads every exported name with its kind", () => {
    const kinds = Object.fromEntries(model.exports.map(({ name, kind }) => [name, kind]));
    expect(kinds).toEqual({
      Beam: "type",
      Fade: "interface",
      LampConfig: "interface",
      Lamp: "class",
      lamp: "function",
      LAMPS_PER_ROOM: "variable",
    });
  });

  test("keeps a union alias as written, with no fields", () => {
    expect(exported("Beam")).toMatchObject({ type: '"wide" | "narrow"', fields: [] });
  });

  test("reads a field's type as written, whether it is optional, and its tags", () => {
    const [beam] = exported("LampConfig").fields;
    expect(beam).toMatchObject({
      name: "beam",
      type: "Beam",
      isOptional: true,
      isReadonly: true,
      doc: "How the light falls.",
      tags: [{ name: "default", text: '"wide"' }],
    });
  });

  test("opens a group the package writes into its fields, with their tags", () => {
    const fade = exported("LampConfig").fields.find((field) => field.name === "fade");
    expect(fade?.type).toBe("Partial<Fade>");
    expect(fade?.fields.map(({ name, tags }) => [name, tags])).toEqual([
      ["duration", [{ name: "default", text: "300" }]],
    ]);
  });

  test("leaves an array and a browser type unopened", () => {
    const fields = exported("LampConfig").fields;
    expect(fields.find((field) => field.name === "colours")?.fields).toEqual([]);
    expect(fields.find((field) => field.name === "target")).toMatchObject({
      isReadonly: false,
      fields: [],
    });
  });

  test("prints a method field's whole type, not only what it returns", () => {
    const lit = exported("LampConfig").fields.find((field) => field.name === "lit");
    expect(lit).toMatchObject({ type: "(after: number) => void", fields: [] });
  });

  test("reads a class's statics, constructor, getter and methods, private ones flagged", () => {
    const members = exported("Lamp").members.map(({ name, kind, isStatic, isPrivate }) => ({
      name,
      kind,
      isStatic,
      isPrivate,
    }));
    expect(members).toEqual([
      { name: "brightness", kind: "property", isStatic: true, isPrivate: false },
      { name: "config", kind: "property", isStatic: false, isPrivate: true },
      { name: "constructor", kind: "constructor", isStatic: false, isPrivate: false },
      { name: "isLit", kind: "getter", isStatic: false, isPrivate: false },
      { name: "on", kind: "method", isStatic: false, isPrivate: false },
      { name: "wait", kind: "method", isStatic: false, isPrivate: true },
    ]);
  });

  test("reads a method's parameters with their docs, and leaves its param tags to them", () => {
    const on = member("on");
    expect(on?.signatures[0]?.params).toEqual([
      {
        name: "after",
        type: "number",
        isOptional: true,
        doc: "How long to wait first, in milliseconds.",
      },
    ]);
    expect(on?.signatures[0]?.returns).toBe("void");
    expect(on?.tags).toEqual([]);
  });

  test("reads the constructor's signature from the class", () => {
    expect(member("constructor")?.signatures[0]?.params).toEqual([
      { name: "config", type: "LampConfig", isOptional: false, doc: "What it is made with." },
    ]);
  });

  test("keeps a getter's tags", () => {
    expect(member("isLit")).toMatchObject({
      type: "boolean",
      tags: [{ name: "throws", text: "With no target." }],
    });
  });

  test("keeps a class's fires tags", () => {
    expect(exported("Lamp").tags.map(({ name }) => name)).toEqual(["fires", "fires"]);
  });

  test("reads a function's signature", () => {
    expect(exported("lamp").signatures.map(({ params, returns }) => [params, returns])).toEqual([
      [[], "Lamp"],
    ]);
  });
});
