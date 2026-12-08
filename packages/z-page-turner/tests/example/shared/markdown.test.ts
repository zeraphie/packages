import { describe, expect, test } from "bun:test";

import { pagesOf } from "../../../example/shared/markdown.js";

describe("the README as pages", () => {
  test("starts a page at each second-level heading, with the title leading the first", () => {
    const pages = pagesOf("# Title\n\n`name`\n\n## One\n\nFirst.\n\n## Two\n\nSecond.\n");
    expect(pages).toEqual([
      "<h1>Title</h1><p><code>name</code></p><h2>One</h2><p>First.</p>",
      "<h2>Two</h2><p>Second.</p>",
    ]);
  });

  test("joins the lines of a paragraph, and parts paragraphs at a blank line", () => {
    expect(pagesOf("## One\n\nA line\nand another.\n\nA second.\n")).toEqual([
      "<h2>One</h2><p>A line and another.</p><p>A second.</p>",
    ]);
  });

  test("keeps fenced code as written: a # in it is no heading, and its markup is made safe", () => {
    const pages = pagesOf(
      '## One\n\n```css\n#book {\n  height: 1px;\n}\n```\n\n```html\n<div id="a">\n```\n'
    );
    expect(pages).toEqual([
      "<h2>One</h2><pre><code>#book {\n  height: 1px;\n}</code></pre>" +
        '<pre><code>&lt;div id="a"&gt;</code></pre>',
    ]);
  });

  test("reads a table's head and rows, without the line between them", () => {
    const pages = pagesOf(
      "## One\n\n| Key | What |\n| --- | --- |\n| `a` | first |\n| `b` | second |\n"
    );
    expect(pages).toEqual([
      '<h2>One</h2><div class="table"><table><thead><tr><th>Key</th><th>What</th></tr></thead>' +
        "<tbody><tr><td><code>a</code></td><td>first</td></tr>" +
        "<tr><td><code>b</code></td><td>second</td></tr></tbody></table></div>",
    ]);
  });

  test("reads a list, an item to a line", () => {
    expect(pagesOf("## One\n\n- first\n- `second`\n")).toEqual([
      "<h2>One</h2><ul><li>first</li><li><code>second</code></li></ul>",
    ]);
  });

  test("leaves out a comment, and makes markup in a line safe", () => {
    expect(pagesOf("## One\n\n<!-- a note -->\n\nA <b> & more.\n")).toEqual([
      "<h2>One</h2><p>A &lt;b&gt; &amp; more.</p>",
    ]);
  });

  test("leaves out a picture", () => {
    expect(pagesOf("# Title\n\n![A book](./docs/turning.png)\n\n## One\n\nFirst.\n")).toEqual([
      "<h1>Title</h1><h2>One</h2><p>First.</p>",
    ]);
  });

  test("reads Windows line ends as it reads the others", () => {
    expect(pagesOf("## One\r\n\r\nFirst.\r\n")).toEqual(["<h2>One</h2><p>First.</p>"]);
  });
});
