/**
 * ─ The code an example shows ─
 *
 * The explorer's code area shows only the lines of an example that connect
 * the package to its element or component. The example marks them in its
 * own source, between `// #region snippet` and `// #endregion` lines, in
 * one or more regions; the regions are joined in order, the marks left
 * out. The package's import reads as a user would write it.
 */

const START = /^\s*\/\/ #region snippet\s*$/u;
const END = /^\s*\/\/ #endregion\b.*$/u;

// An import, at the head of a file, which the rest is not dedented against.
const IMPORT = /^import\s/u;

// The package's own entry, as an example in its folder imports it.
const OWN_ENTRY = /from "(?:\.\.\/)+src\/index\.js"/gu;

// A file an entry imports from its own folder: `./ReadmeBook.js`.
const OWN_FOLDER_IMPORT = /^import\s[^;]*?from\s+"\.\/([^"/]+)\.js"/gmu;

/**
 * The marked lines of a source, joined in order; undefined when it marks none.
 *
 * The lines keep their indent against one another, taken back by the least
 * indent among them, imports aside, so a snippet from inside a function
 * starts at the left.
 *
 * @param path Where the source is, for an error.
 * @throws {Error} When a region is opened and not closed, or closed and not opened.
 */
export function snippetOf(source: string, path: string): string | undefined {
  const marked: string[] = [];
  let isIn = false;
  let regions = 0;
  for (const [at, line] of source.replace(/\r\n/gu, "\n").split("\n").entries()) {
    if (START.test(line)) {
      if (isIn) {
        throw new Error(`${path} opens a snippet region on line ${at + 1} inside another.`);
      }
      isIn = true;
      regions += 1;
    } else if (END.test(line)) {
      if (!isIn) {
        throw new Error(`${path} closes a snippet region on line ${at + 1} that was not opened.`);
      }
      isIn = false;
    } else if (isIn) {
      marked.push(line);
    }
  }
  if (isIn) {
    throw new Error(`${path} opens a snippet region and never closes it with // #endregion.`);
  }
  if (regions === 0) {
    return undefined;
  }
  const indents = marked
    .filter((line) => line.trim() !== "" && !IMPORT.test(line))
    .map((line) => line.length - line.trimStart().length);
  const least = indents.length === 0 ? 0 : Math.min(...indents);
  return marked
    .map((line) => (IMPORT.test(line) ? line : line.slice(Math.min(least, line.length))))
    .join("\n")
    .trim();
}

/**
 * The files an example's snippet is read from: its entry, then each file the entry imports from its
 * own folder, in the order it imports them, so a React entry that only mounts a component leads to
 * the component.
 *
 * @param entry The entry's path, from the repo's root.
 * @param sources Every example script by its path, as text.
 */
export function snippetFiles(
  entry: string,
  sources: Readonly<Record<string, string>>
): [path: string, source: string][] {
  const source = sources[entry];
  if (source === undefined) {
    return [];
  }
  const folder = entry.slice(0, entry.lastIndexOf("/") + 1);
  const imported = [...source.matchAll(OWN_FOLDER_IMPORT)].flatMap(([, name]) =>
    [".ts", ".tsx"].flatMap((extension) => {
      const path = `${folder}${name ?? ""}${extension}`;
      const text = sources[path];
      return text === undefined ? [] : [[path, text] as [string, string]];
    })
  );
  return [[entry, source], ...imported];
}

/**
 * An example's snippet, from the files its entries lead to, with the package's own import as a user
 * of the package writes it.
 *
 * @param entries The example's entry scripts, from the repo's root.
 * @param sources Every example script by its path, as text.
 * @param name The package's published name.
 * @throws {Error} When none of the files marks a snippet, naming the entries.
 */
export function exampleSnippet(
  entries: readonly string[],
  sources: Readonly<Record<string, string>>,
  name: string
): { code: string; language: "typescript" | "tsx" } {
  const files = entries.flatMap((entry) => snippetFiles(entry, sources));
  const found = files.flatMap(([path, source]) => {
    const code = snippetOf(source, path);
    return code === undefined ? [] : [{ path, code }];
  });
  if (found.length === 0) {
    throw new Error(
      `${entries.join(", ")} marks no snippet: put the lines that connect ${name} between ` +
        "// #region snippet and // #endregion, in the entry or a file it imports from its folder."
    );
  }
  return {
    code: found.map(({ code }) => code.replace(OWN_ENTRY, `from "${name}"`)).join("\n\n"),
    language: found.some(({ path }) => path.endsWith(".tsx")) ? "tsx" : "typescript",
  };
}
