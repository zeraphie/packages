/**
 * ─ Highlight ─
 *
 * Code coloured ahead with Shiki, in hexpunk's two themes, and handed to
 * hp-code in the browser: `colouredCode` runs where the page is built, and
 * `themedLines` and `colouredBlock` run on the page.
 */

export { codeLanguageOf, colouredCode, type CodeLanguage, type ColouredCode } from "./colour.js";
export { colouredBlock, themedLines } from "./page.js";
