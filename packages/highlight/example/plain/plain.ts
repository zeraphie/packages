/**
 * ─ Code coloured, then drawn ─
 *
 * A piece of TypeScript and a piece of JSON, each coloured in both themes
 * and drawn as an hp-code that shows the lines for the theme it sits in.
 * Here the colouring runs on the page, so the example runs alone; a site
 * colours ahead and sends only the lines. Stopping it empties the page.
 */

import { HpCode } from "@hexpunk/core";
import { runExample } from "z-packages-example-helper";

// #region snippet
import { colouredBlock, colouredCode, themedLines, type CodeLanguage } from "../../src/index.js";

// #endregion

/** An element the example's page must hold. */
function need(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) {
    throw new Error(`The example's page has no ${selector}; its index.html draws it.`);
  }
  return found;
}

const CODE: Record<"typescript" | "json", string> = {
  typescript: `import { PageTurner } from "z-page-turner";

const turner = new PageTurner({ pages: ".page" });
turner.attach(book);`,
  json: `{
  "pages": ".page",
  "turnAnimation": { "duration": 600 }
}`,
};

runExample(() => {
  const homes = { typescript: need("#typescript"), json: need("#json") };
  let isStopped = false;

  // #region snippet
  HpCode.setHighlighter(themedLines);

  /** Colours a piece of code and draws it in its home. */
  async function draw(home: HTMLElement, code: string, language: CodeLanguage): Promise<void> {
    const coloured = await colouredCode(code, language);
    if (!isStopped) {
      home.replaceChildren(colouredBlock(code, language, coloured));
    }
  }
  // #endregion

  void draw(homes.typescript, CODE.typescript, "typescript");
  void draw(homes.json, CODE.json, "json");
  return () => {
    isStopped = true;
    homes.typescript.replaceChildren();
    homes.json.replaceChildren();
  };
});
