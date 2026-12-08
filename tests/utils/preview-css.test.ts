import { describe, expect, test } from "bun:test";

import { scopedToPreview, stoppingAtPreview } from "../../src/utils/preview-css.js";

/** The rules inside the scope the stylesheet comes back in. */
function rulesOf(css: string): string {
  const scoped = scopedToPreview(css, ".example");
  return scoped.slice(scoped.indexOf("{") + 2, -2);
}

describe("keeping an example's styles to its preview", () => {
  test("scopes the whole stylesheet to the element that holds the example", () => {
    expect(scopedToPreview("h1 { margin: 0; }", ".example")).toBe(
      "@scope (.example) {\nh1 { margin: 0; }\n}"
    );
  });

  test("points the page's own rules at the scope", () => {
    expect(rulesOf(":root { --a: 1; }\nhtml { b: 2; }\nbody { c: 3; }")).toBe(
      ":scope { --a: 1; }\n:scope { b: 2; }\n:scope { c: 3; }"
    );
  });

  test("keeps what follows the page in a selector", () => {
    expect(rulesOf("body[data-bare] > :is(h1, p) { d: 4; }")).toBe(
      ":scope[data-bare] > :is(h1, p) { d: 4; }"
    );
    expect(rulesOf("body .book{e:5}")).toBe(":scope .book{e:5}");
  });

  test("takes html and body together as the one preview", () => {
    expect(rulesOf("html body > h1 { f: 6; }")).toBe(":scope > h1 { f: 6; }");
  });

  test("reads each selector of a list", () => {
    expect(rulesOf("html, .demo, body p { g: 7; }")).toBe(":scope, .demo, :scope p { g: 7; }");
  });

  test("leaves rules that are not about the page as they are", () => {
    const css = ".bar label { display: flex; }\n.room { padding: 18px; }\nh1 { margin: 0; }";
    expect(rulesOf(css)).toBe(css);
  });

  test("leaves a name that only starts like the page", () => {
    const css = "bodyguard { h: 8; }\n.html { i: 9; }\nhtml-like { j: 10; }";
    expect(rulesOf(css)).toBe(css);
  });

  test("reads the rules inside an at-rule, and leaves the at-rule", () => {
    expect(rulesOf("@media (width < 600px) { body { k: 11; } }")).toBe(
      "@media (width < 600px) { :scope { k: 11; } }"
    );
  });

  test("reads minified CSS", () => {
    expect(rulesOf(":root{--a:1}html{overflow-x:clip}body{margin:0}")).toBe(
      ":scope{--a:1}:scope{overflow-x:clip}:scope{margin:0}"
    );
  });

  test("reads a rule with a comment before it, whose words hold commas", () => {
    expect(rulesOf("/* Its colours, its type. */\n:root { --a: 1; }")).toBe("\n:scope { --a: 1; }");
  });

  test("leaves the values in a declaration alone", () => {
    const css = '.x { content: "body"; font-family: html; }';
    expect(rulesOf(css)).toBe(css);
  });
});

describe("stopping the site's styles at the preview", () => {
  test("scopes the stylesheet from the page down to the preview, not into it", () => {
    expect(stoppingAtPreview("h1 { color: blue; }", ".example")).toBe(
      "\n@scope (:root) to (.example) {\nh1 { color: blue; }\n}"
    );
  });

  test("keeps keyframes outside the scope, steps and all", () => {
    const css =
      ".a { animation: in 1s; }\n@keyframes in { from { opacity: 0; } to { opacity: 1; } }\n.b { c: d; }";
    expect(stoppingAtPreview(css, ".example")).toBe(
      "@keyframes in { from { opacity: 0; } to { opacity: 1; } }\n@scope (:root) to (.example) {\n.a { animation: in 1s; }\n\n.b { c: d; }\n}"
    );
  });

  test("keeps keyframes from minified CSS", () => {
    expect(stoppingAtPreview("@keyframes a{0%{b:c}to{b:d}}.e{f:g}", ".example")).toBe(
      "@keyframes a{0%{b:c}to{b:d}}\n@scope (:root) to (.example) {\n.e{f:g}\n}"
    );
  });
});
