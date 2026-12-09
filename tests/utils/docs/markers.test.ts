import { describe, expect, test } from "bun:test";

import { DocFileError, parseDocFile } from "../../../src/utils/docs/markers.js";

const FILE = "packages/lamp/docs/config.md";

function errorOf(text: string): string {
  try {
    parseDocFile(text, FILE);
  } catch (error) {
    if (error instanceof DocFileError) {
      return error.message.split(": ")[0] ?? "";
    }
    throw error;
  }
  throw new Error("the file was read with no error");
}

describe("parseDocFile", () => {
  test("reads the label and order, and splits the Markdown at each marker with its line", () => {
    const text = [
      "---",
      "label: Config",
      "order: 2",
      "---",
      "",
      "Some words.",
      "<!-- api doc LampConfig -->",
      "",
      "<!-- api table LampConfig -->",
      "More words.",
    ].join("\n");
    expect(parseDocFile(text, FILE)).toEqual({
      label: "Config",
      order: 2,
      chunks: [
        { kind: "markdown", text: "Some words." },
        { kind: "marker", block: "doc", name: "LampConfig", line: 7 },
        { kind: "marker", block: "table", name: "LampConfig", line: 9 },
        { kind: "markdown", text: "More words." },
      ],
    });
  });

  test("reads every kind of marker, with spaces round its words", () => {
    const text =
      "---\nlabel: Lamp\norder: 1\n---\n<!--api members Lamp-->\n  <!--  api events Lamp  -->";
    expect(parseDocFile(text, FILE).chunks).toEqual([
      { kind: "marker", block: "members", name: "Lamp", line: 5 },
      { kind: "marker", block: "events", name: "Lamp", line: 6 },
    ]);
  });

  test("takes a quoted label and Windows line ends", () => {
    expect(parseDocFile('---\r\nlabel: "A: B"\r\norder: 3\r\n---\r\n', FILE)).toEqual({
      label: "A: B",
      order: 3,
      chunks: [],
    });
  });

  test("leaves a plain HTML comment in the Markdown", () => {
    const text = "---\nlabel: A\norder: 1\n---\n<!-- a note -->";
    expect(parseDocFile(text, FILE).chunks).toEqual([
      { kind: "markdown", text: "<!-- a note -->" },
    ]);
  });

  test("makes a fenced code block a piece of its own, with its language, and a marker in it code", () => {
    const text = [
      "---",
      "label: Config",
      "order: 1",
      "---",
      "Before.",
      "```ts",
      "const a = 1;",
      "<!-- api doc LampConfig -->",
      "```",
      "~~~~",
      "plain",
      "~~~",
      "~~~~",
      "After.",
    ].join("\n");
    expect(parseDocFile(text, FILE).chunks).toEqual([
      { kind: "markdown", text: "Before." },
      { kind: "code", code: "const a = 1;\n<!-- api doc LampConfig -->", language: "ts" },
      { kind: "code", code: "plain\n~~~", language: "" },
      { kind: "markdown", text: "After." },
    ]);
  });

  test("names the file's last line for a code block never closed", () => {
    expect(errorOf("---\nlabel: A\norder: 1\n---\n```ts\nconst a = 1;")).toBe(`${FILE}:6`);
  });

  test("names the file and line of a line that starts a marker but is not one", () => {
    expect(errorOf("---\nlabel: A\norder: 1\n---\n\n<!-- api tabel Lamp -->")).toBe(`${FILE}:6`);
  });

  test("refuses a file with no front matter, or with no closing fence", () => {
    expect(errorOf("# Config")).toBe(`${FILE}:1`);
    expect(errorOf("---\nlabel: A\norder: 1\n")).toBe(`${FILE}:1`);
  });

  test("refuses a front matter key it does not know, or an order that is not a whole number", () => {
    expect(errorOf("---\nlabel: A\ntitle: B\n---")).toBe(`${FILE}:3`);
    expect(errorOf("---\nlabel: A\norder: first\n---")).toBe(`${FILE}:3`);
  });

  test("refuses front matter missing its label or its order", () => {
    expect(errorOf("---\nlabel: A\n---")).toBe(`${FILE}:1`);
    expect(errorOf("---\norder: 1\n---")).toBe(`${FILE}:1`);
  });
});
