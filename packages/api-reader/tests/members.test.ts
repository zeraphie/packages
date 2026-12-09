import { describe, expect, test } from "bun:test";

import { classMembers } from "../src/members.js";
import { ApiNameError, type ApiExport, type ApiMember, type ApiModel } from "../src/model.js";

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

function modelWith(members: ApiMember[], kind: ApiExport["kind"] = "class"): ApiModel {
  return {
    entry: "src/index.ts",
    exports: [
      { name: "Lamp", kind, doc: "", tags: [], type: "Lamp", fields: [], members, signatures: [] },
    ],
  };
}

const names = (members: readonly ApiMember[]): string[] => members.map((one) => one.name);

describe("classMembers", () => {
  test("sorts a class's members by kind, each kind in source order", () => {
    const sorted = classMembers(
      modelWith([
        member("defaults", "property", { isStatic: true }),
        member("canDraw", "method", { isStatic: true }),
        member("config", "property", { isPrivate: true }),
        member("constructor", "constructor"),
        member("current", "getter"),
        member("attach", "method"),
        member("width", "setter"),
        member("apply", "method", { isPrivate: true }),
      ]),
      "Lamp"
    );
    expect({
      statics: names(sorted.statics),
      constructors: names(sorted.constructors),
      getters: names(sorted.getters),
      methods: names(sorted.methods),
      properties: names(sorted.properties),
    }).toEqual({
      statics: ["defaults", "canDraw"],
      constructors: ["constructor"],
      getters: ["current", "width"],
      methods: ["attach", "apply"],
      properties: ["config"],
    });
  });

  test("keeps private members, flagged", () => {
    const { methods } = classMembers(
      modelWith([member("apply", "method", { isPrivate: true })]),
      "Lamp"
    );
    expect(methods.map((one) => one.isPrivate)).toEqual([true]);
  });

  test("refuses a name that is not a class", () => {
    expect(() => classMembers(modelWith([], "interface"), "Lamp")).toThrow(ApiNameError);
  });
});
