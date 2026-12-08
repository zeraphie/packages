/**
 * ─ An example's styles, kept to its preview ─
 *
 * An example's stylesheets are written for a page of its own, so their rules
 * reach the whole page: `:root`, `html` and `body`, and every `h1` or link.
 * Shown in the explorer, the example's page is the preview. So the stylesheet
 * is scoped to the element that holds it, and its rules for the page are
 * pointed at that element: the example looks as it does alone, and nothing
 * of it reaches the site. The site's own element styles stop at the same
 * element, so nothing of the site reaches the example either.
 */

/** The selector of the element that holds an example's page in the explorer. */
export const PREVIEW = ".example";

// A whole `@keyframes` block, with the blocks of its steps inside it.
const KEYFRAMES = /@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/gu;

// A comment, taken out first: its words can hold commas, which would split a selector.
const COMMENT = /\/\*[\s\S]*?\*\//gu;

// A rule's selectors: what comes before a `{`, back to the last `}`, `{` or `;`.
const PRELUDE = /([^{};]+)\{/gu;

// The page itself at the head of a selector, as one or more of `:root`, `html` and `body`, joined
// by a space or a `>`, and what ends it: the selector's end, a space, or more of the same compound.
const PAGE_HEAD = /^(\s*)(?::root|html|body)(?:\s*>?\s*(?::root|html|body))*(?=$|[\s>+~.:#[,])/u;

/**
 * An example's stylesheet scoped to the element that holds it, its rules for the page on that
 * element.
 *
 * At-rules are left as they are, and the rules inside them are read the same way. Comments are
 * left out.
 *
 * @param css The stylesheet's text.
 * @param scope The selector of the element that holds the example, such as `.example`.
 */
export function scopedToPreview(css: string, scope: string): string {
  const pointed = css.replace(COMMENT, "").replace(PRELUDE, (rule, prelude: string) =>
    prelude.trimStart().startsWith("@")
      ? rule
      : `${prelude
          .split(",")
          .map((selector) => selector.replace(PAGE_HEAD, "$1:scope"))
          .join(",")}{`
  );
  return `@scope (${scope}) {\n${pointed}\n}`;
}

/**
 * A stylesheet for the whole site that stops at the preview, so an example shows without it.
 *
 * Its `@keyframes` are left outside the scope, where every browser takes them.
 *
 * @param css The stylesheet's text.
 * @param scope The selector of the element that holds the example, such as `.example`.
 */
export function stoppingAtPreview(css: string, scope: string): string {
  const keyframes = (css.match(KEYFRAMES) ?? []).join("\n");
  return `${keyframes}\n@scope (:root) to (${scope}) {\n${css.replace(KEYFRAMES, "")}\n}`;
}
