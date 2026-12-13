import { describe, expect, test } from "bun:test";

import { readExamplePage } from "../../src/utils/example-page.js";

const PLAIN = "/packages/z-page-turner/example/plain/index.html";

const MADE_WITH = '<meta name="made-with" content="Plain" />';
const EXPECTED_HEIGHT = '<meta name="expected-height" content="668px" />';

function page(
  head: string,
  body: string,
  madeWith = MADE_WITH,
  expectedHeight = EXPECTED_HEIGHT
): string {
  return `<!doctype html>\n<html lang="en">\n<head>${madeWith}${expectedHeight}${head}</head>\n<body>\n${body}\n</body>\n</html>`;
}

describe("reading an example page", () => {
  test("takes the body, without its scripts", () => {
    const read = readExamplePage(
      page(
        "",
        '<h1>A book</h1>\n<div id="book"></div>\n<script type="module" src="./plain.ts"></script>'
      ),
      PLAIN
    );
    expect(read.body).toBe('<div id="book"></div>');
  });

  test("takes the heading and words the body opens on out of it, for the head row", () => {
    const read = readExamplePage(
      page(
        "",
        '<h1>A <em>book</em></h1>\n<p>\n  Turn it.\n  <a href="../">All</a>\n</p>\n<p>More</p>\n<div id="book"></div>'
      ),
      PLAIN
    );
    expect(read.title).toBe("A book");
    expect(read.words).toBe('Turn it. <a href="../">All</a>');
    expect(read.body).toBe('<p>More</p>\n<div id="book"></div>');
  });

  test("takes a heading with no words after it", () => {
    const read = readExamplePage(page("", '<h1>A book</h1><div id="book"></div>'), PLAIN);
    expect([read.title, read.words, read.body]).toEqual([
      "A book",
      undefined,
      '<div id="book"></div>',
    ]);
  });

  test("leaves a body that opens on no heading as it is", () => {
    const read = readExamplePage(page("", '<div id="book"></div><h1>Later</h1>'), PLAIN);
    expect([read.title, read.words, read.body]).toEqual([
      undefined,
      undefined,
      '<div id="book"></div><h1>Later</h1>',
    ]);
  });

  test("resolves the entry scripts against the page's folder, in order", () => {
    const read = readExamplePage(
      page(
        "",
        '<script type="module" src="./plain.ts"></script><script type="module" src="../shared/more.ts"></script>'
      ),
      PLAIN
    );
    expect(read.entries).toEqual([
      "/packages/z-page-turner/example/plain/plain.ts",
      "/packages/z-page-turner/example/shared/more.ts",
    ]);
  });

  test("resolves the linked stylesheets, in order, and leaves other links out", () => {
    const read = readExamplePage(
      page(
        '<link rel="icon" href="./icon.svg" /><link rel="stylesheet" href="../shared/page.css" /><link href="./own.css" rel="stylesheet">',
        ""
      ),
      PLAIN
    );
    expect(read.stylesheets).toEqual([
      "/packages/z-page-turner/example/shared/page.css",
      "/packages/z-page-turner/example/plain/own.css",
    ]);
  });

  test("keeps a body's attributes out of what it takes", () => {
    expect(
      readExamplePage(page("", "<p>Hi</p>").replace("<body>", '<body class="x">'), PLAIN).body
    ).toBe("<p>Hi</p>");
  });

  test("takes what the page says it is made with", () => {
    expect(readExamplePage(page("", ""), PLAIN).madeWith).toBe("Plain");
    expect(
      readExamplePage(page("", "", '<meta content=" Lit " name="made-with">'), PLAIN).madeWith
    ).toBe("Lit");
  });

  test("refuses a page that does not say what it is made with", () => {
    expect(() => readExamplePage(page("", "", ""), PLAIN)).toThrow(Error);
    expect(() =>
      readExamplePage(page("", "", '<meta name="made-with" content="" />'), PLAIN)
    ).toThrow(Error);
    expect(() =>
      readExamplePage(page("", "", '<meta name="description" content="Lit" />'), PLAIN)
    ).toThrow(Error);
  });

  test("takes where what the page is made with lives, when it says", () => {
    expect(readExamplePage(page("", ""), PLAIN).madeWithLink).toBeUndefined();
    const head = '<meta content=" https://lit.dev " name="made-with-link">';
    expect(readExamplePage(page(head, ""), PLAIN).madeWithLink).toBe("https://lit.dev");
  });

  test("refuses a made-with link that is not an https address", () => {
    for (const link of ["", "lit.dev", "http://lit.dev", "javascript:alert(1)"]) {
      const head = `<meta name="made-with-link" content="${link}" />`;
      expect(() => readExamplePage(page(head, ""), PLAIN)).toThrow(Error);
    }
  });

  test("takes the height the page expects its example to take", () => {
    expect(readExamplePage(page("", ""), PLAIN).expectedHeight).toBe("668px");
    expect(
      readExamplePage(
        page("", "", MADE_WITH, '<meta content=" 24.5rem " name="expected-height">'),
        PLAIN
      ).expectedHeight
    ).toBe("24.5rem");
  });

  test("refuses a page with no expected height, or one that is not a length", () => {
    for (const meta of [
      "",
      '<meta name="expected-height" content="" />',
      '<meta name="expected-height" content="668" />',
      '<meta name="expected-height" content="50%" />',
      '<meta name="expected-height" content="1px; color: red" />',
      '<meta name="expected-height" content="1px}body{x:1" />',
    ]) {
      expect(() => readExamplePage(page("", "", MADE_WITH, meta), PLAIN)).toThrow(Error);
    }
  });

  test("refuses a page with no body", () => {
    expect(() => readExamplePage("<p>no body</p>", PLAIN)).toThrow(Error);
  });

  test("refuses a script the explorer cannot run", () => {
    expect(() => readExamplePage(page("", "<script>start();</script>"), PLAIN)).toThrow(Error);
    expect(() => readExamplePage(page("", '<script src="./classic.js"></script>'), PLAIN)).toThrow(
      Error
    );
    expect(() =>
      readExamplePage(page("", '<script type="module" src="./a.ts">start();</script>'), PLAIN)
    ).toThrow(Error);
  });
});
