import { describe, expect, test } from "bun:test";

import {
  branchPaths,
  countOf,
  pathOf,
  previewOf,
  treeRows,
  type TreeRow,
} from "../../../example/plain/tree.js";

const VALUE = {
  "rows()": [{ key: "beam", isOptional: true, tags: [] }, { key: "fade" }],
  none: null,
  count: 2,
};

/** A row as the page writes it, without its indent. */
function written(row: TreeRow): string {
  const key = row.key === "" ? "" : `${row.key}: `;
  const preview = row.preview === "" ? "" : ` ${row.preview}`;
  const count = row.count === "" ? "" : `  ${row.count}`;
  return `${key}${row.value}${preview}${row.hasComma ? "," : ""}${count}`;
}

describe("treeRows", () => {
  test("folds every object and list to one row while none is open", () => {
    expect(treeRows(VALUE, new Set()).map(written)).toEqual([
      '"rows()": [ {…}, {…} ],  2 items',
      '"none": null,',
      '"count": 2',
    ]);
  });

  test("gives an open one its brackets and its entries' rows, a level in", () => {
    const open = new Set([pathOf(["rows()"]), pathOf(["rows()", "0"])]);
    const rows = treeRows(VALUE, open);
    expect(rows.map((row) => `${row.depth} ${written(row)}`)).toEqual([
      '0 "rows()": [',
      "1 {",
      '2 "key": "beam",',
      '2 "isOptional": true,',
      '2 "tags": []',
      "1 },",
      '1 { "key": "fade" }  1 key',
      "0 ],",
      '0 "none": null,',
      '0 "count": 2',
    ]);
  });

  test("says which rows fold and which way each lies", () => {
    const rows = treeRows(VALUE, new Set([pathOf(["rows()"])]));
    expect(rows.map((row) => row.isOpen)).toEqual([true, false, false, null, null, null]);
  });

  test("names a row by its key, or by its place in a list", () => {
    const rows = treeRows(VALUE, new Set([pathOf(["rows()"])]));
    expect(rows.slice(0, 2).map((row) => row.name)).toEqual(["rows()", "item 0"]);
  });

  test("leaves out an entry that holds nothing, as JSON does", () => {
    const value = { row: { key: "lit", default: undefined, doc: "x" } };
    expect(treeRows(value, new Set()).map(written)).toEqual([
      '"row": { "key": "lit", "doc": "x" }  2 keys',
    ]);
    expect(treeRows(value, new Set([pathOf(["row"])])).map(written)).toEqual([
      '"row": {',
      '"key": "lit",',
      '"doc": "x"',
      "}",
    ]);
  });

  test("gives each value its kind", () => {
    expect(treeRows({ a: "x", b: 1, c: false, d: null, e: {} }, new Set())).toMatchObject([
      { kind: "string" },
      { kind: "number" },
      { kind: "boolean" },
      { kind: "null" },
      { kind: "bracket", value: "{}", isOpen: null },
    ]);
  });
});

describe("previewOf", () => {
  test("shows the first three entries, then that there are more", () => {
    expect(previewOf({ a: 1, b: "two", c: [3], d: 4 })).toBe('"a": 1, "b": "two", "c": […], …');
  });

  test("cuts a long string short", () => {
    expect(previewOf(["How the light falls on it."])).toBe('"How the light f…"');
  });
});

test("countOf counts a list's items and an object's keys", () => {
  expect([countOf([1]), countOf([1, 2]), countOf({ a: 1 }), countOf({ a: 1, b: 2 })]).toEqual([
    "1 item",
    "2 items",
    "1 key",
    "2 keys",
  ]);
});

test("branchPaths gives every object and list that holds something, outermost first", () => {
  expect(branchPaths(VALUE)).toEqual([
    pathOf(["rows()"]),
    pathOf(["rows()", "0"]),
    pathOf(["rows()", "1"]),
  ]);
});
