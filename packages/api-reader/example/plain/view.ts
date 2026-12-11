/**
 * ─ What the page shows of a model ─
 *
 * The reader's output for the lamp, as the page shows it: the calls a docs
 * page makes, with what each gives, for the Code tab, and the same data as
 * plain tables for the Preview tab. Pure, so the tests read it.
 */

import { eventsOf } from "../../src/events.js";
import { classMembers } from "../../src/members.js";
import { exportNamed, type ApiMember, type ApiModel } from "../../src/model.js";
import { typeTable } from "../../src/table.js";

/** One table: its title, its columns, and a row of cells per entry. */
export interface ViewTable {
  readonly title: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

// #region snippet
/** What the reader's helpers give for the lamp, by the call that gives it, for the Code tab. */
export function lampOutput(model: ApiModel): Record<string, unknown> {
  return {
    'typeTable(model, "LampConfig")': typeTable(model, "LampConfig"),
    'eventsOf(model, "Lamp")': eventsOf(model, "Lamp"),
    'classMembers(model, "Lamp")': classMembers(model, "Lamp"),
    'exportNamed(model, "lamp", ["function"])': exportNamed(model, "lamp", ["function"]),
  };
}
// #endregion

/** The same output as plain tables, one per kind of tag the toggles change, for the Preview tab. */
export function lampTables(model: ApiModel): ViewTable[] {
  const groups: readonly (readonly ApiMember[])[] = Object.values(classMembers(model, "Lamp"));
  const members = groups.flat().filter((member) => !member.isPrivate);
  return [
    {
      title: "LampConfig",
      columns: ["Key", "Type", "Default"],
      rows: typeTable(model, "LampConfig").map((row) => [row.key, row.type, row.default ?? ""]),
    },
    {
      title: "Lamp: events",
      columns: ["Event", "Doc"],
      rows: eventsOf(model, "Lamp").map((event) => [event.name, event.doc]),
    },
    {
      title: "Lamp: members",
      columns: ["Name", "Params", "Throws"],
      rows: members.map((member) => [
        member.name,
        member.signatures
          .flatMap((signature) => signature.params)
          .filter((param) => param.doc !== "")
          .map((param) => `${param.name}: ${param.doc}`)
          .join("\n"),
        member.tags
          .filter((tag) => tag.name === "throws")
          .map((tag) => tag.text)
          .join("\n"),
      ]),
    },
    {
      title: "lamp: examples",
      columns: ["Example"],
      rows: exportNamed(model, "lamp", ["function"])
        .tags.filter((tag) => tag.name === "example")
        .map((tag) => [tag.text]),
    },
  ];
}
