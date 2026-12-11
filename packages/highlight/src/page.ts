/**
 * ─ Coloured lines on the page ─
 *
 * The browser half: an hp-code holds its coloured lines in a template for
 * each theme, and hands hp-code the ones for the theme it sits in. Nothing
 * here colours code, so a page that takes it takes no highlighter.
 */

import type { CodeLanguage, ColouredCode } from "./colour.js";

/**
 * The lines hp-code draws for a block, read from the block's own template for the theme it sits
 * in; hand it to `HpCode.setHighlighter`. Null when the block holds no coloured lines, so hp-code
 * shows its text plain.
 *
 * @param _code The block's text, which the template already holds coloured.
 * @param _language What it is written in, which the template already holds coloured.
 * @param element The hp-code asking, whose theme picks the template.
 */
export function themedLines(
  _code: string,
  _language: string,
  element?: HTMLElement
): string | null {
  const theme = element && getComputedStyle(element).getPropertyValue("--hp-theme-name").trim();
  const lines = element?.querySelector<HTMLTemplateElement>(
    `template[data-theme="${theme === "light" ? "light" : "dark"}"]`
  );
  return lines?.innerHTML ?? null;
}

/**
 * An hp-code block of code coloured ahead, built in the browser: its text, with a template of
 * lines for each theme that `themedLines` reads. A new one each time, since hp-code reads its text
 * once.
 *
 * @param code The code, as text.
 * @param language What it is written in.
 * @param coloured The code's lines, as `colouredCode` gave them.
 */
export function colouredBlock(
  code: string,
  language: CodeLanguage,
  coloured: ColouredCode
): HTMLElement {
  const block = document.createElement("hp-code");
  block.setAttribute("language", language);
  for (const theme of ["dark", "light"] as const) {
    const lines = document.createElement("template");
    lines.dataset.theme = theme;
    lines.innerHTML = coloured[theme];
    block.append(lines);
  }
  block.append(code);
  return block;
}
