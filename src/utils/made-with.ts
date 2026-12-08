/**
 * ─ What an example is made with ─
 *
 * An example page says what framework it is made with. An example is a
 * folder, and its name need not be a framework's, so the framework is read
 * from what the example's entry imports. An entry that imports none of the
 * frameworks known here is made with no framework: plain.
 */

/** The frameworks the explorer knows, by the package an entry imports them from. */
const FRAMEWORKS: Readonly<Record<string, string>> = {
  lit: "Lit",
  react: "React",
};

/** What an example made with no known framework is called. */
export const PLAIN = "Plain";

// What an import or export takes from: `from "x"`, `import "x"` and `import("x")`.
const SPECIFIER = /\b(?:from|import)\s*\(?\s*["']([^"']+)["']/gu;

/**
 * The framework an example is made with, from its entry's source: the first
 * framework it imports, or plain when it imports none.
 *
 * @param source The text of the example's entry script.
 */
export function madeWith(source: string): string {
  for (const [, specifier = ""] of source.matchAll(SPECIFIER)) {
    const framework = FRAMEWORKS[packageOf(specifier)];
    if (framework !== undefined) {
      return framework;
    }
  }
  return PLAIN;
}

// The package a bare specifier names, `lit` for `lit/decorators.js`; empty for a path.
function packageOf(specifier: string): string {
  if (/^[./]/u.test(specifier)) {
    return "";
  }
  const parts = specifier.split("/");
  return (specifier.startsWith("@") ? parts.slice(0, 2) : parts.slice(0, 1)).join("/");
}
