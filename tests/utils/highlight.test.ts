import { describe, expect, test } from "bun:test";

import { codeLanguageOf, colouredCode } from "../../src/utils/highlight.js";

const CODE = `import { PageTurner } from "z-page-turner";

const turner = new PageTurner({ pages: ".page" });
turner.attach(book);`;

const TAGS = /<[^>]+>/gu;

function textOf(html: string): string {
  return html
    .replace(TAGS, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&#x3C;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&");
}

describe("colouredCode", () => {
  test("gives one line of HTML for each line of code, in both themes", async () => {
    const coloured = await colouredCode(CODE, "typescript");
    expect(coloured.dark.split("\n")).toHaveLength(4);
    expect(coloured.light.split("\n")).toHaveLength(4);
  });

  test("keeps the code's own text, line by line", async () => {
    const coloured = await colouredCode(CODE, "typescript");
    expect(coloured.dark.split("\n").map(textOf)).toEqual(CODE.split("\n"));
    expect(coloured.light.split("\n").map(textOf)).toEqual(CODE.split("\n"));
  });

  test("leaves out the pre and code that hp-code draws itself", async () => {
    const { dark } = await colouredCode(CODE, "typescript");
    expect(dark).not.toContain("<pre");
    expect(dark).not.toContain("<code");
  });

  test("colours each theme its own way", async () => {
    const { dark, light } = await colouredCode(CODE, "typescript");
    expect(dark).toContain("color:");
    expect(dark).not.toBe(light);
  });

  test("escapes markup in the code, so a JSX line stays text", async () => {
    const jsx = `const page = <section className="page">One</section>;`;
    const { dark } = await colouredCode(jsx, "tsx");
    expect(dark).not.toContain("<section");
    expect(textOf(dark)).toBe(jsx);
  });
});

test("colouredCode keeps plain text as it is, one line for each", async () => {
  const { dark } = await colouredCode("a < b\nc", "text");
  expect(dark.split("\n").map(textOf)).toEqual(["a < b", "c"]);
});

describe("codeLanguageOf", () => {
  test("colours TypeScript and JavaScript as TypeScript, TSX and JSX as TSX, whatever their case", () => {
    expect(["ts", "TypeScript", "js", "javascript", "mjs", "cjs"].map(codeLanguageOf)).toEqual(
      Array(6).fill("typescript")
    );
    expect(["tsx", "JSX"].map(codeLanguageOf)).toEqual(["tsx", "tsx"]);
  });

  test("shows any other code, or code with no language named, as plain text", () => {
    expect(["", "css", "html", "sh"].map(codeLanguageOf)).toEqual(Array(4).fill("text"));
  });
});
