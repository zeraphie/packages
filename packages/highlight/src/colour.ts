/**
 * ─ Code coloured ahead ─
 *
 * Code is coloured with Shiki before a page is served, while the site is
 * built or a snapshot is written, in hexpunk's two themes, the ones its own
 * showcase uses. hp-code takes the finished lines in the browser, so no
 * highlighter, grammar or theme is sent to the page.
 */

import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/**
 * The languages code is coloured in: an example's entries and a docs page's code are TypeScript,
 * with or without JSX, and data is JSON; any other code is shown as plain text.
 */
export type CodeLanguage = "typescript" | "tsx" | "json" | "text";

/**
 * The language to colour a fenced code block in, from the name its fence gives: TypeScript for
 * TypeScript or JavaScript, which its grammar reads too, TSX for TSX or JSX, and plain text for
 * anything else.
 */
export function codeLanguageOf(fenceName: string): CodeLanguage {
  const name = fenceName.trim().toLowerCase();
  if (["ts", "typescript", "js", "javascript", "mjs", "cjs"].includes(name)) {
    return "typescript";
  }
  if (["tsx", "jsx"].includes(name)) {
    return "tsx";
  }
  return "text";
}

/** A piece of code coloured for each of hexpunk's themes, as hp-code draws its lines. */
export interface ColouredCode {
  dark: string;
  light: string;
}

// The themes hexpunk's showcase colours code in, one for each of its themes.
const THEMES = { dark: "tokyo-night", light: "github-light" } as const;

// Shiki wraps the lines in a <pre> and a <code>; hp-code draws its own.
const WRAPPER = /^<pre[^>]*><code[^>]*>|<\/code><\/pre>$/gu;

let highlighter: Promise<HighlighterCore> | undefined;

/**
 * Colours a piece of code in both of hexpunk's themes, as the lines hp-code draws: one line of
 * HTML for each line of code, joined by newlines.
 *
 * @param code The code, as text.
 * @param language What it is written in.
 */
export async function colouredCode(code: string, language: CodeLanguage): Promise<ColouredCode> {
  highlighter ??= createHighlighterCore({
    themes: [import("shiki/themes/tokyo-night.mjs"), import("shiki/themes/github-light.mjs")],
    langs: [
      import("shiki/langs/typescript.mjs"),
      import("shiki/langs/tsx.mjs"),
      import("shiki/langs/json.mjs"),
    ],
    engine: createJavaScriptRegexEngine(),
  });
  const shiki = await highlighter;
  const lines = (theme: string): string =>
    shiki.codeToHtml(code, { lang: language, theme }).replace(WRAPPER, "");
  return { dark: lines(THEMES.dark), light: lines(THEMES.light) };
}
