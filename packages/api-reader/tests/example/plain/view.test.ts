import { describe, expect, test } from "bun:test";

import snapshot from "../../../example/plain/lamp.json";
import { lampOutput, lampTables, type ViewTable } from "../../../example/plain/view.js";
import type { ApiModel } from "../../../src/model.js";

const models = snapshot.models as Record<string, ApiModel>;

function modelWith(key: string): ApiModel {
  const model = models[key];
  if (model === undefined) {
    throw new Error(`the snapshot holds no model for "${key}"`);
  }
  return model;
}

const ALL = modelWith("default+fires+example+throws+param");
const NONE = modelWith("");

function table(model: ApiModel, title: string): ViewTable {
  const found = lampTables(model).find((candidate) => candidate.title === title);
  if (found === undefined) {
    throw new Error(`no table "${title}"`);
  }
  return found;
}

describe("lampOutput", () => {
  test("gives each helper's output by the call that gives it", () => {
    expect(Object.keys(lampOutput(ALL))).toEqual([
      'typeTable(model, "LampConfig")',
      'eventsOf(model, "Lamp")',
      'classMembers(model, "Lamp")',
      'exportNamed(model, "lamp", ["function"])',
    ]);
  });
});

describe("lampTables", () => {
  test("shows a field's default only while @default is kept", () => {
    expect(table(ALL, "LampConfig").rows[0]).toEqual(["beam", "Beam", '"wide"']);
    expect(table(NONE, "LampConfig").rows[0]).toEqual(["beam", "Beam", ""]);
  });

  test("lists the events only while @fires is kept", () => {
    expect(table(ALL, "Lamp: events").rows.map(([name]) => name)).toEqual(["lamp-on", "lamp-off"]);
    expect(table(NONE, "Lamp: events").rows).toEqual([]);
  });

  test("gives a member's params and throws only while their tags are kept", () => {
    const on = (model: ApiModel) =>
      table(model, "Lamp: members").rows.find(([name]) => name === "on");
    const isLit = (model: ApiModel) =>
      table(model, "Lamp: members").rows.find(([name]) => name === "isLit");
    expect(on(ALL)?.[1]).toBe("after: How long to wait first, in milliseconds.");
    expect(on(NONE)?.[1]).toBe("");
    expect(isLit(ALL)?.[2]).toBe("With no target.");
    expect(isLit(NONE)?.[2]).toBe("");
  });

  test("leaves private members out", () => {
    const names = table(ALL, "Lamp: members").rows.map(([name]) => name);
    expect(names).not.toContain("wait");
    expect(names).not.toContain("config");
  });

  test("shows the function's example only while @example is kept", () => {
    expect(table(ALL, "lamp: examples").rows).toEqual([["lamp().on(200);"]]);
    expect(table(NONE, "lamp: examples").rows).toEqual([]);
  });
});
