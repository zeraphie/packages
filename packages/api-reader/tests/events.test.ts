import { describe, expect, test } from "bun:test";

import { eventsOf } from "../src/events.js";
import { ApiNameError, type ApiModel, type ApiTag } from "../src/model.js";

function modelWith(tags: ApiTag[]): ApiModel {
  return {
    entry: "src/index.ts",
    exports: [
      {
        name: "Lamp",
        kind: "class",
        doc: "",
        tags,
        type: "Lamp",
        fields: [],
        members: [],
        signatures: [],
      },
    ],
  };
}

describe("eventsOf", () => {
  test("reads each fires tag as the event's name and what is said of it, in order", () => {
    const model = modelWith([
      { name: "fires", text: "lamp-on When it lights,\nwith no detail." },
      { name: "example", text: "lamp.on();" },
      { name: "fires", text: "lamp-off" },
    ]);
    expect(eventsOf(model, "Lamp")).toEqual([
      { name: "lamp-on", doc: "When it lights,\nwith no detail." },
      { name: "lamp-off", doc: "" },
    ]);
  });

  test("gives none for a name with no fires tags", () => {
    expect(eventsOf(modelWith([]), "Lamp")).toEqual([]);
  });

  test("refuses a name the entry point does not export", () => {
    expect(() => eventsOf(modelWith([]), "Torch")).toThrow(ApiNameError);
  });
});
